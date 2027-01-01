import type { z } from "astro/zod";
import { debounceTime, distinctUntilChanged, Subject, Subscription } from "rxjs";

import { geolocationSearchSchema, manualSearchSchema } from "@/components/search/searchSchema";
import { toast } from "@/components/toast/toast";
import { CONFESSIONAL_PRESETS, type DenominationId } from "@/constants/denominations";
import { eventBus } from "@/lib/eventBus";
import { FilterUpdatedEvent, SearchSubmittedEvent, UseLocationEvent } from "@/lib/events";
import { Logger } from "@/lib/Logger";

export interface ChurchFilterFormData {
    location: string;
    radius: string;
    denominations: DenominationId[];
}

export class ChurchFilterComponent {
    private logger: Logger;

    private readonly FILTER_DEBOUNCE = 500;

    // internal subject to track updates to the denomination filter
    private filterUpdates$ = new Subject<DenominationId[]>();

    // subscriptions are stored here to clean up state
    private subscriptions = new Subscription();

    constructor(private form: HTMLFormElement) {
        this.logger = new Logger("ChurchFilterComponent");
    }

    /**
     * Sets up event listeners and other state data for component.
     */
    public init(): void {
        // listen for form changes
        this.subscriptions.add(this.listenToFilterUpdates());

        // clear red error highlight
        this.form.addEventListener("input", (evt) => this.onClearError(evt));

        // this will handle both submit options
        this.form.addEventListener("submit", (evt) => this.onSubmit(evt));

        // listen for preset selections
        this.form
            .querySelector("#denomination-presets")!
            .addEventListener("click", (evt) => this.onPresetSelected(evt));

        // listen for denomination chip selections
        this.form
            .querySelector("#denomination-pool")!
            .addEventListener("click", (evt) => this.onDenominationSelected(evt));

        // resets form state on page reload
        window.addEventListener("pageshow", () => {
            if (this.form) {
                this.form.reset();
            }
        });
    }

    /**
     * All filter updates will pipe through filterUpdates$ and then publish a new FilterUpdatedEvent
     * to update the map parameters accordingly.
     *
     * @returns Subscription from filter update Subject
     */
    private listenToFilterUpdates(): Subscription {
        return this.filterUpdates$
            .pipe(
                debounceTime(this.FILTER_DEBOUNCE), // delay form updates to preserve tokens
                distinctUntilChanged((prev, curr) => {
                    // prevent submitting duplicate submissions
                    return (
                        prev.length === curr.length && prev.every((id, index) => id === curr[index])
                    );
                }),
            )
            .subscribe((denominations) => {
                if (denominations.length === 0) {
                    this.showFieldErrors([
                        {
                            code: "too_small",
                            minimum: 1,
                            origin: "array",
                            inclusive: true,
                            path: ["denominations"],
                            message: "Select at least one denomination.",
                        },
                    ]);
                    return;
                }

                this.clearFieldError("denominations");
                eventBus.publish(new FilterUpdatedEvent({ denominations }));
            });
    }

    /**
     * Validates the submitted filter form, massages the data, and publishes a new SearchSubmittedEvent
     * to update the map with new parameters.
     *
     * @param event submit event containing the form
     * @returns
     */
    private onSubmit(event: SubmitEvent): void {
        // prevent page reload on submit
        event.preventDefault();

        this.logger.debug("Form submitted", this.form);

        const submitter = event.submitter as HTMLButtonElement;
        const action = submitter.value ?? "manual";

        // extract form data
        const rawValues = this.getFormData();

        if (action === "geolocation") {
            const result = geolocationSearchSchema.safeParse(rawValues);

            if (!result.success) {
                toast.error("Geolocation failed.");
                this.showFieldErrors(result.error.issues);
                return;
            }

            this.clearAllFieldErrors();
            eventBus.publish(new UseLocationEvent(result.data));

            return;
        }

        const result = manualSearchSchema.safeParse(rawValues);

        if (!result.success) {
            toast.error(result.error.issues.map((issue) => issue.message));
            this.showFieldErrors(result.error.issues);
            return;
        }

        this.clearAllFieldErrors();

        eventBus.publish(new SearchSubmittedEvent(result.data));
    }

    /**
     * Updates the styling for the preset selections, selects the appropriate corresponding
     * denomination chips, and emits the array of selected denominations.
     *
     * @param event click event
     */
    private onPresetSelected(event: Event): void {
        const target = event.target;
        const denominationPool = this.form.querySelector("#denomination-pool")!;

        // only listen for button clicks
        if (target instanceof HTMLButtonElement) {
            const preset = target.dataset["preset"]!;

            const denominations = CONFESSIONAL_PRESETS[preset];
            this.logger.debug(`Filtering for preset ${preset}: denominations=${denominations}`);

            this.syncPresetHighlight(denominations, preset);

            // activate denomination filters
            const children = denominationPool.children;

            for (let i = 0; i < children.length; i++) {
                const node = children[i];

                const id = node.getAttribute("id") as DenominationId;
                const input = node.children[0] as HTMLInputElement;

                if (denominations.includes(id)) {
                    input.checked = true;
                } else {
                    input.checked = false;
                }
            }

            // emit form change
            this.filterUpdates$.next(this.getFormData().denominations);
        }
    }

    /**
     * Updates denomination chip styling, and emits the array of selected denominations.
     *
     * @param event click event
     */
    private onDenominationSelected(event: Event): void {
        if (event.target instanceof HTMLInputElement) {
            const { denominations } = this.getFormData();
            this.syncPresetHighlight(denominations);
        }

        // emit current filter form
        this.filterUpdates$.next(this.getFormData().denominations);
    }

    /**
     * Update the active denomination preset based on either a passed preset value, or the list of currently
     * selected denominations.
     *
     * @param selected selected denominations by ID
     * @param preset denomination preset
     */
    private syncPresetHighlight(selected: DenominationId[], preset?: string): void {
        const matchedPreset =
            preset ??
            Object.entries(CONFESSIONAL_PRESETS).find(
                ([, ids]) =>
                    ids.length === selected.length && ids.every((id) => selected.includes(id)),
            )?.[0];

        this.form.querySelectorAll<HTMLButtonElement>(".preset-chip").forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.preset === matchedPreset);
        });
    }

    /**
     * Clears error state from input element when the form submission is malformatted.
     *
     * @param event input event
     */
    private onClearError(event: InputEvent): void {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name) {
            this.clearFieldError(target.name);
        }
    }

    /**
     * Displays errors for any malformatted input fields.
     *
     * @param issues issues reported from Zod after form validation
     */
    private showFieldErrors(issues: z.core.$ZodIssue[]): void {
        this.clearAllFieldErrors();

        let firstInvalidInput: HTMLInputElement | null = null;

        for (const issue of issues) {
            const fieldName = String(issue.path[0] ?? "");

            if (!fieldName) {
                continue;
            }

            const group = this.form.querySelector<HTMLElement>(
                `.field-group[data-field="${fieldName}"]`,
            );
            const caption = this.form.querySelector<HTMLElement>(`#error-${fieldName}`);

            group?.classList.add("has-error");

            if (caption) {
                caption.textContent = issue.message;
                caption.hidden = false;
            }

            if (fieldName === "denominations") {
                const denominationPool = group?.querySelector<HTMLElement>(".denomination-pool");
                denominationPool?.setAttribute("aria-invalid", "true");
            } else {
                const input = this.form.querySelector<HTMLInputElement>(`[name="${fieldName}"]`);
                input?.setAttribute("aria-invalid", "true");

                if (!firstInvalidInput && input) {
                    firstInvalidInput = input;
                }
            }
        }

        firstInvalidInput?.focus();
    }

    /**
     * Clears error message and styling from the specified input field.
     *
     * @param fieldName field to clear error from
     */
    private clearFieldError(fieldName: string): void {
        const group = this.form.querySelector<HTMLElement>(
            `.field-group[data-field="${fieldName}"]`,
        );
        const caption = this.form.querySelector<HTMLElement>(`#error-${fieldName}`);

        group?.classList.remove("has-error");

        if (fieldName === "denominations") {
            group?.querySelector(".denomination-pool")?.removeAttribute("aria-invalid");
        } else {
            this.form
                .querySelector<HTMLInputElement>(`[name="${fieldName}"]`)
                ?.removeAttribute("aria-invalid");
        }

        if (caption) {
            caption.textContent = "";
            caption.hidden = true;
        }
    }

    /**
     * Clears all field error state.
     */
    private clearAllFieldErrors(): void {
        this.form.querySelectorAll<HTMLElement>(".field-group[data-field]").forEach((group) => {
            const fieldName = group.dataset.field;
            if (fieldName) {
                this.clearFieldError(fieldName);
            }
        });
    }

    /**
     * Extracts all relevant form data from the filter form.
     *
     * @returns church filter form data
     */
    private getFormData(): ChurchFilterFormData {
        const formData = new FormData(this.form);

        return {
            location: (formData.get("location") as string) ?? "",
            radius: formData.get("radius") as string,
            denominations: formData.getAll("denominations") as DenominationId[],
        };
    }

    /**
     * Tears down component.
     */
    public destroy(): void {
        this.subscriptions.unsubscribe();
    }
}

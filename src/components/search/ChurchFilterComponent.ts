import { geolocationSearchSchema, manualSearchSchema } from "@/components/search/searchSchema";
import { eventBus } from "@/lib/eventBus";
import { SearchSubmittedEvent, UseLocationEvent } from "@/lib/events";
import { Logger } from "@/lib/Logger";
import { toast } from "@/lib/toast";

export enum ChurchFormElement{
    LOCATION = "location-input",
    RADIUS = "radius-input"
}

export class ChurchFilterComponent {
    private logger: Logger;

    constructor(private rootElement: HTMLElement) {
        this.logger = new Logger("ChurchFilterComponent");
    }

    public init(): void {
        const form = this.rootElement.querySelector("form");

        // add event listeners
        // this will handle both submit options
        form?.addEventListener("submit", (evt) => this.onSubmit(evt, form));

        // TODO: event listener to update preset filters
        // need to appropriately set .is-active
        // emit filter update

        // TODO: denomination filter event listener
        // clear .is-active on the preset when choosing filters, or activate the appropriate filter
        // when the corresponding chips are selected (e.g., "all")
        // emit filter update and update map

        window.addEventListener("pageshow", () => {
            if (form) {
                form.reset();
            }
        })
    }

    private onSubmit(event: SubmitEvent, form: HTMLFormElement): void {
        // prevent page reload on submit
        event.preventDefault();

        this.logger.debug("Form submitted", form);

        const submitter = event.submitter as HTMLButtonElement;
        const action = submitter.value ?? "manual";

        // extract form data
        const rawValues = Object.fromEntries(new FormData(form));

        if (action === "geolocation") {
            const result = geolocationSearchSchema.safeParse(rawValues);

            if (!result.success) {
                toast.error("Geolocation failed.");
                return;
            }

            eventBus.publish(
                new UseLocationEvent(result.data)
            );

            return;
        }

        this.logger.debug("rawValues=", rawValues);
        const result = manualSearchSchema.safeParse(rawValues);
        this.logger.debug("parse output:", result);

        if (!result.success) {
            toast.error(result.error.issues[0].message);
            return;
        }
        
        const payload = new SearchSubmittedEvent(result.data);

        eventBus.publish(payload);
    }
}
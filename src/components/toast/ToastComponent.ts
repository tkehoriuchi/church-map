import { eventBus } from "@/lib/eventBus";
import { EventStreamName, ShowToastEvent } from "@/lib/events";

export class ToastComponent {
    private toastTimeoutId: number | undefined;

    constructor(
        private toastElement: HTMLElement,
        private toastMessageElement: HTMLElement,
        private toastCloseButton: HTMLElement,
    ) {
        //
    }

    public init(): void {
        // add listener for close button
        this.toastCloseButton.addEventListener("click", () => this.hide());

        // add listener for toast events
        eventBus.getEventStream(EventStreamName.SHOW_TOAST).subscribe((event: ShowToastEvent) => {
            this.showToast(event.payload.message, event.payload.variant, event.payload.durationMs);
        });
    }

    public showToast(
        message: string | string[],
        variant: "error" | "info" | "success" = "info",
        durationMs = 5000,
    ) {
        if (!this.toastElement || !this.toastMessageElement) {
            return;
        }

        this.toastMessageElement.replaceChildren();

        if (Array.isArray(message)) {
            if (message.length === 1) {
                this.toastMessageElement.textContent = message[0];
            } else {
                const list = document.createElement("ul");
                list.className = "toast-list";

                for (const item of message) {
                    const li = document.createElement("li");
                    li.textContent = item;
                    list.appendChild(li);
                }
                this.toastMessageElement.appendChild(list);
            }
        } else {
            this.toastMessageElement.textContent = message;
        }

        this.toastElement.setAttribute("data-variant", variant);
        this.toastElement.classList.add("is-visible");
        this.toastElement.setAttribute("aria-hidden", "false");

        window.clearTimeout(this.toastTimeoutId);
        this.toastTimeoutId = window.setTimeout(() => {
            this.toastElement.classList.remove("is-visible");
            this.toastElement.setAttribute("aria-hidden", "true");
        }, durationMs);
    }

    public hide() {
        window.clearTimeout(this.toastTimeoutId);
        if (this.toastElement) {
            this.toastElement.classList.remove("is-visible");
            this.toastElement.setAttribute("aria-hidden", "true");
        }
    }
}

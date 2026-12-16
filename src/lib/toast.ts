import { eventBus } from "@/lib/eventBus";
import { ShowToastEvent } from "@/lib/events";

// wrapper to simplify publishing of toast events
export const toast = {
    error: (message: string | string[], durationMs = 5000) =>
        eventBus.publish(new ShowToastEvent({ message, variant: "error", durationMs })),
    info: (message: string | string[], durationMs = 4000) =>
        eventBus.publish(new ShowToastEvent({ message, variant: "info", durationMs })),
    success: (message: string | string[], durationMs = 4000) =>
        eventBus.publish(new ShowToastEvent({ message, variant: "success", durationMs })),
};

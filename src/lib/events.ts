// EVENT ENUM
export enum EventStreamName {
    SEARCH_SUBMITTED = "search:submitted",
    USE_LOCATION = "useLocation",
    SHOW_TOAST = "showToast",
    FILTER_UPDATED = "filterUpdated"
}

// EVENT TYPES
export type ToastVariant = "error" | "info" | "success";

// EVENT PAYLOAD INTERFACES
export interface SearchEventPayload {
    location?: string;
    radius?: number;
}

export interface UseLocationEventPayload {
    radius?: number;
}

export interface ToastPayload {
    message: string | string[];
    variant?: "error" | "info" | "success";
    durationMs?: number;
}

export interface FilterUpdatedPayload {
    denominations: string[]
}

// APP EVENTS
/** Generic app event to be extended by consumers. */
export class AppEvent {
    constructor(public type: string) {
        this.type = type;
    }
}

/** Event emitted when user submits a search for a location. */
export class SearchSubmittedEvent extends AppEvent {
    constructor(public readonly payload: SearchEventPayload) {
        super(EventStreamName.SEARCH_SUBMITTED);
    }
}

/** Event emitted when user requests to use location on the map. */
export class UseLocationEvent extends AppEvent {
    constructor(public readonly payload: UseLocationEventPayload) {
        super(EventStreamName.USE_LOCATION);
    }
}

/** Event emitted when a toast notification needs to display a message. */
export class ShowToastEvent extends AppEvent {
    constructor(public readonly payload: ToastPayload) {
        super(EventStreamName.SHOW_TOAST);
    }
}

export class FilterUpdatedEvent extends AppEvent {
    constructor(public readonly payload: FilterUpdatedPayload) {
        super(EventStreamName.FILTER_UPDATED);
    }
}

// EVENT TYPE
export type EventType = 
    SearchSubmittedEvent 
    | UseLocationEvent 
    | ShowToastEvent
    | FilterUpdatedEvent;

export type EventForStream<K extends EventStreamName> = Extract<EventType, { type: K }>;

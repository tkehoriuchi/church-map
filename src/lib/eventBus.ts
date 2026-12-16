import { filter, Observable, Subject } from "rxjs";

import { EventStreamName, type EventForStream, type EventType } from "@/lib/events";
import { Logger } from "@/lib/Logger";

export class EventBus {
    private logger = new Logger("EventBus");
    private eventBus$ = new Subject<EventType>();

    public publish<T extends EventType>(event: T): void {
        this.logger.debug(`Published ${event.type}`, event);
        this.eventBus$.next(event);
    }

    public getEventStream<K extends EventStreamName>(streamName: K): Observable<EventForStream<K>> {
        return this.eventBus$.pipe(
            filter((event): event is EventForStream<K> => event.type === streamName),
        );
    }
}

export const eventBus = new EventBus();

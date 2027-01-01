import {
    combineLatest,
    distinctUntilChanged,
    filter,
    map,
    merge,
    Observable,
    startWith,
    Subject,
    switchMap,
    takeUntil,
} from "rxjs";

import { toast } from "@/components/toast/toast";
import { DENOMINATIONS, type DenominationId } from "@/constants/denominations";
import { eventBus } from "@/lib/eventBus";
import {
    EventStreamName,
    FilterUpdatedEvent,
    SearchSubmittedEvent,
    UseLocationEvent,
} from "@/lib/events";
import { Logger } from "@/lib/Logger";
import { findChurches } from "@/services/churchService";

import { ChurchMapController, type Location } from "./ChurchMapController";

export class ChurchMapComponent {
    private mapController: ChurchMapController;
    private logger: Logger;

    private destroy$ = new Subject();

    private location$: Observable<Location> = merge(
        eventBus.getEventStream(EventStreamName.SEARCH_SUBMITTED),
        eventBus.getEventStream(EventStreamName.USE_LOCATION),
    ).pipe(
        switchMap(async (event) => this.findLocation(event)),
        filter((location): location is Location => location !== undefined),
        takeUntil(this.destroy$),
    );
    private activeFilter$: Observable<DenominationId[]> = eventBus
        .getEventStream(EventStreamName.FILTER_UPDATED)
        .pipe(
            map((event: FilterUpdatedEvent) => event.payload.denominations),
            startWith(DENOMINATIONS.map((d) => d.id)),
        );

    // rootElement should only be passed if there would be multiple ChurchMap components on a page
    // TODO: refactor component to take rootElement
    // should be a fairly simple find/replace, e.g., document.getElementById("map") -> rootElement.querySelector("#map")
    // Note the hash (#) in the refactored element access.
    constructor(/* private rootElement: HTMLElement */) {
        this.logger = new Logger("ChurchMapComponent");
        this.mapController = new ChurchMapController();
        this.mapController.mount(document.getElementById("map") as HTMLElement, {
            lat: 38.8339,
            lng: -104.8214,
        });
    }

    public init(): void {
        this.addListeners();
    }

    public addListeners(): void {
        combineLatest([this.location$, this.activeFilter$])
            .pipe(
                distinctUntilChanged(),
                switchMap(async ([location, denominations]) => {
                    const churches = await findChurches({
                        location: { lat: location.location.lat(), lng: location.location.lng() },
                        radiusMiles: location.radius,
                        denominations,
                    });

                    return { location, churches };
                }),
                takeUntil(this.destroy$),
            )
            .subscribe(({ location, churches }) => {
                if (churches && churches.length > 0) {
                    this.mapController.renderChurches(churches);
                }

                if (location) {
                    this.mapController.flyTo(location);
                    if (location.radius) {
                        this.mapController.showSearchRadius(location.location, location.radius);
                    }
                }
            });
    }

    private async findLocation(
        event: SearchSubmittedEvent | UseLocationEvent,
    ): Promise<Location | undefined> {
        this.showOverlay(
            event.type === EventStreamName.USE_LOCATION
                ? "Finding your location..."
                : `Searching for ${event.payload.location}...`,
        );

        try {
            this.logger.debug(event);

            if (event.type === EventStreamName.SEARCH_SUBMITTED) {
                return await this.mapController.searchPlace(event.payload);
            }

            return await this.mapController.getUserLocation(event.payload.radius);
        } catch (error) {
            if (error instanceof GeolocationPositionError) {
                if (error.code === error.TIMEOUT) {
                    this.logger.warn("Geolocation timed out; keeping default map center.");
                } else if (error.code === error.PERMISSION_DENIED) {
                    this.logger.warn("Geolocation failed due to permission denied.");
                }
            } else {
                this.logger.warn("Got error", error);
            }

            toast.error("Unable to resolve location");

            return undefined;
        } finally {
            this.hideOverlay();
        }
    }

    private showOverlay(message: string): void {
        const overlay = document.getElementById("map-overlay");
        const overlayText = document.getElementById("map-overlay-text");

        if (overlayText) {
            overlayText.textContent = message;
        }

        if (overlay) {
            overlay.hidden = false;
        }
    }

    private hideOverlay(): void {
        const overlay = document.getElementById("map-overlay");

        if (overlay) {
            overlay.hidden = true;
        }
    }

    public destroy(): void {
        this.destroy$.next(undefined);
    }
}

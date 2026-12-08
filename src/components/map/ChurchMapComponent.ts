import { distinctUntilChanged, switchMap } from "rxjs";

import { eventBus } from "@/lib/eventBus";
import { EventStreamName, SearchSubmittedEvent } from "@/lib/events";
import { Logger } from "@/lib/Logger";
import { toast } from "@/lib/toast";

import { ChurchMapController, type Location } from "./ChurchMapController";

export class ChurchMapComponent {
    private mapController: ChurchMapController;
    private logger: Logger;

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
        eventBus
            .getEventStream(EventStreamName.SEARCH_SUBMITTED)
            .pipe(
                distinctUntilChanged(),
                switchMap((event: SearchSubmittedEvent) => this.onSearchSubmitted(event)),
            )
            .subscribe((location) => {
                if (location) {
                    this.mapController.flyTo(location);
                    if (location.radius) {
                        this.mapController.showSearchRadius(location.location, location.radius);
                    }
                }
            });

        eventBus
            .getEventStream(EventStreamName.USE_LOCATION)
            .pipe(switchMap(() => this.onUseLocation()))
            .subscribe((userLocation: Location | undefined) => {
                if (userLocation) {
                    this.mapController.flyTo(userLocation);
                    if (userLocation.radius) {
                        this.mapController.showSearchRadius(userLocation.location, userLocation.radius);
                    }
                }
            });
    }

    private onSearchSubmitted(event: SearchSubmittedEvent): Promise<Location | undefined> {
        const searchPayload = event.payload;

        // favor geocode in prod
        return this.mapController.searchPlace(searchPayload).catch((error) => {
            this.logger.warn("Got error", error);
            return undefined;
        });
    }

    private onUseLocation(): Promise<Location | undefined> {
        // show loading overlay
        const overlay = document.getElementById("map-overlay");
        const overlayText = document.getElementById("map-overlay-text");

        if (overlayText) {
            overlayText.textContent = "Loading...";
        }
        if (overlay) {
            overlay.hidden = false;
        }

        return this.mapController
            .getUserLocation()
            .catch((error: unknown) => {
                // display error toast
                toast.error("Unable to find your location.");
                if (error instanceof GeolocationPositionError) {
                    if (error.code === error.TIMEOUT) {
                        this.logger.warn("Geolocation timed out; keeping default map center.");
                    } else if (error.code === error.PERMISSION_DENIED) {
                        this.logger.warn("Geolocation failed due to permission denied.");
                    }
                } else {
                    this.logger.warn("Got error", error);
                }
                return undefined;
            })
            .finally(() => {
                if (overlay) {
                    overlay.hidden = true;
                }
            });
    }
}

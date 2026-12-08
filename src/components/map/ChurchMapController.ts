import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

import type { Church } from "@/lib/churches/church.types";
import { Logger } from "@/lib/Logger";
import type { SearchEventPayload } from "@/lib/events";

export interface Location {
    formattedAddress: string;
    location: google.maps.LatLng;
    viewport?: google.maps.LatLngBounds;
    isBroadRegion: boolean;
    radius?: number;
}

export class ChurchMapController {
    private map: google.maps.Map | null = null;
    private geocoder: google.maps.Geocoder | null = null;
    private placesLib: google.maps.PlacesLibrary | null = null;
    private markerLib: google.maps.MarkerLibrary | null = null;

    private searchCircle: google.maps.Circle | null = null;
    private churchMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
    private activeInfoWindow: google.maps.InfoWindow | null = null;

    private METERS_IN_MILE = 1609.344;

    private logger: Logger = new Logger("ChurchMapController");

    constructor(private mapId: string = "DEMO_MAP_ID") {
        setOptions({
            key: import.meta.env.PUBLIC_DEMO_KEY,
            v: "weekly",
        });
    }

    /**
     * Creates new Map object to mount to provided HTML element.
     *
     * @param container - Map container
     * @param defaultCenter - default coordinates to init map to
     */
    public async mount(container: HTMLElement, defaultCenter: google.maps.LatLngLiteral): Promise<void> {
        const { Map, InfoWindow } = (await importLibrary("maps")) as google.maps.MapsLibrary;

        this.map = new Map(container, {
            center: defaultCenter,
            zoom: 12,
            mapId: this.mapId,
        });

        this.activeInfoWindow = new InfoWindow();
    }

    public async getUserLocation(): Promise<Location> {
        return new Promise((resolve, reject) => {
            if (!("geolocation" in navigator)) {
                reject(new Error("Geolocation is not supported by your browser."));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position: GeolocationPosition) => {
                    const location: Location = {
                        formattedAddress: "My Location",
                        location: new google.maps.LatLng({
                            lat: position.coords.latitude,
                            lng: position.coords.longitude,
                        }),
                        isBroadRegion: false,
                    };
                    resolve(location);
                },
                (error: GeolocationPositionError) => {
                    reject(error);
                },
                {
                    enableHighAccuracy: false, // true,
                    timeout: 10000,
                    maximumAge: 300000, // 0
                },
            );
        });
    }

    /**
     * Finds requested place from the user.
     *
     * @param query - requested place to search for
     * @returns a Promise containing the search result or undefined
     */
    public async geocodeLocation(query: string): Promise<Location | undefined> {
        if (!this.geocoder) {
            const { Geocoder } = (await importLibrary("geocoding")) as google.maps.GeocodingLibrary;
            this.geocoder = new Geocoder();
        }

        this.logger.debug(`Geocoding location for ${query}`);
        const { results } = await this.geocoder.geocode({
            address: query.trim(),
            region: "us",
        });

        const match = results?.[0];
        if (!match?.geometry?.location) {
            this.logger.warn(`${query} not found. Returning undefined.`);
            return undefined;
        }

        const broadTypes = new Set(["administrative_area_level_1", "country"]);
        const isBroadRegion = match.types.some((t) => broadTypes.has(t));

        return {
            formattedAddress: match.formatted_address,
            location: match.geometry.location,
            viewport: match.geometry.viewport,
            isBroadRegion,
        };
    }

    /**
     * Searches for the place requested by the user.
     * NOTE: favor geocodeLocation() over this as it is cheaper.
     *
     * @param query - requested place to search for
     * @returns a Promise containing the search result or undefined
     */
    public async searchPlace(searchPayload: SearchEventPayload): Promise<Location | undefined> {
        if (!this.placesLib) {
            this.placesLib = (await importLibrary("places")) as google.maps.PlacesLibrary;
        }

        this.logger.debug(`Searching for place ${searchPayload.location}, radius=${searchPayload.radius}`);
        const { places } = await this.placesLib.Place.searchByText({
            textQuery: searchPayload.location,
            fields: ["displayName", "formattedAddress", "location", "viewport", "types"],
        });

        const match = places?.[0];
        if (!match?.location) {
            this.logger.warn(`${searchPayload.location} not found. Returning undefined.`);
            return undefined;
        }

        const broadTypes = new Set(["administrative_area_level_1", "country"]);
        const isBroadRegion = (match.types ?? []).some((t) => broadTypes.has(t));

        return {
            formattedAddress: match.formattedAddress ?? match.displayName ?? searchPayload.location!, // maybe shouldn't coerce truthiness
            location: match.location,
            viewport: match.viewport ?? undefined,
            isBroadRegion,
            radius: searchPayload.radius
        };
    }

    /**
     * Centers map on the requested place.
     *
     * @param place - place to pan the map to
     */
    public flyTo(place: Location): void {
        if (!this.map) {
            this.logger.warn("Map element not found. Returning.");
            return;
        }

        this.clearSearchRadius();

        this.logger.debug(`Centering map at ${place.location}`);
        if (place.viewport) {
            this.map.panTo(place.location);
            google.maps.event.addListenerOnce(this.map, "idle", () => {
                this.map?.fitBounds(place.viewport!, 24);
            });
        } else {
            this.map.panTo(place.location);
            this.map.setZoom(7);
        }
    }

    public clearSearchRadius(): void {
        this.searchCircle?.setMap(null);
    }

    /**
     * Renders the search radius.
     *
     * @param center - center of the search circle representing the searched for location
     * @param radiusMiles - radius of the search
     */
    public showSearchRadius(center: google.maps.LatLng | google.maps.LatLngLiteral, radiusMiles: number): void {
        if (!this.map) {
            return;
        }

        const radiusMeters = radiusMiles * this.METERS_IN_MILE;

        if (!this.searchCircle) {
            this.searchCircle = new google.maps.Circle({
                map: this.map,
                center,
                radius: radiusMeters,
                strokeColor: "#2563ed",
                strokeOpacity: 0.6,
                strokeWeight: 2,
                fillColor: "#3b82f6",
                fillOpacity: 0.12,
                clickable: false,
            });
        } else {
            this.searchCircle.setCenter(center);
            this.searchCircle.setRadius(radiusMeters);
            this.searchCircle.setMap(this.map);
        }

        // consider calling fitRadiusAroundPoint() (with some modifications) instead of repeating this call
        const bounds = this.searchCircle.getBounds();
        if (bounds) {
            this.map.panTo(center);
            google.maps.event.addListenerOnce(this.map, "idle", () => {
                this.map?.fitBounds(bounds, 24);
            });
        }
    }

    public async renderChurches(churches: Church[]): Promise<void> {
        if (!this.map) {
            return;
        }

        if (!this.markerLib) {
            this.markerLib = (await importLibrary("marker")) as google.maps.MarkerLibrary;
        }

        this.clearChurches();

        const { AdvancedMarkerElement } = this.markerLib;

        for (const church of churches) {
            const marker = new AdvancedMarkerElement({
                map: this.map,
                position: church.coordinates,
                title: church.name,
            });

            marker.addEventListener("click", () => {
                if (!this.activeInfoWindow || !this.map) {
                    return;
                }

                // is this the best way to do this?
                this.activeInfoWindow.setContent(`
                    <div style="padding: 4px 2px; max-width: 240px;">
                        <h3 style="margin: 0 0 4px; font-weight: 600; font-size: 14px;">${church.name}</h3>
                        <p style="margin: 0 0 4px; font-size: 12px; color: #4b5563;">
                            ${church.address}<br/>${church.city}, ${church.state} ${church.zip}
                        </p>
                        ${
                            church.denomination
                                ? `<span style="display: inline-block; font-size: 11px; background: #eff6ff; color: #1d4ed8; padding: 2px 6px; border-radius: 4px;">${church.denomination}</span>`
                                : ""
                        }
                    </div>    
                `);
                this.activeInfoWindow.open({ anchor: marker, map: this.map });
            });

            this.churchMarkers.push(marker);
        }
    }

    public clearChurches(): void {
        for (const marker of this.churchMarkers) {
            marker.map = null;
        }
        this.churchMarkers = [];
        this.activeInfoWindow?.close();
    }

    public destroy(): void {
        this.clearChurches();
        this.clearSearchRadius();
        this.map = null;
    }
}

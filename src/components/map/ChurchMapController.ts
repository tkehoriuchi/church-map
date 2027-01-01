import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

import { createChurchPinElement, type ChurchPinHandle } from "@/components/map/churchPinFactory";
import { THEME_COLORS, THEME_FONTS } from "@/constants/theme";
import type { SearchEventPayload } from "@/lib/events";
import { Logger } from "@/lib/Logger";
import type { ChurchSearchResult } from "@/types/church.types";

export interface Location {
    formattedAddress: string;
    location: google.maps.LatLng;
    radius: number;
    viewport?: google.maps.LatLngBounds;
    isBroadRegion: boolean;
}

export class ChurchMapController {
    private map: google.maps.Map | null = null;
    private geocoder: google.maps.Geocoder | null = null;
    private placesLib: google.maps.PlacesLibrary | null = null;
    private markerLib: google.maps.MarkerLibrary | null = null;

    private searchCircle: google.maps.Circle | null = null;
    private churchMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
    private activeInfoWindow: google.maps.InfoWindow | null = null;
    private activePin: ChurchPinHandle | null = null;
    private activeMarker: google.maps.marker.AdvancedMarkerElement | null = null;

    private METERS_IN_MILE = 1609.344;
    private readonly DEFAULT_RADIUS = 10;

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
    public async mount(
        container: HTMLElement,
        defaultCenter: google.maps.LatLngLiteral,
    ): Promise<void> {
        const { Map, InfoWindow } = (await importLibrary("maps")) as google.maps.MapsLibrary;

        this.map = new Map(container, {
            center: defaultCenter,
            zoom: 12,
            mapId: this.mapId,
            clickableIcons: false, // override with custom click events
        });

        this.activeInfoWindow = new InfoWindow({ maxWidth: 300 });

        this.activeInfoWindow.addListener("closeclick", () => {
            this.clearActivePin();
        });

        this.map.addListener("click", () => {
            this.activeInfoWindow?.close();
            this.clearActivePin();
        });
    }

    /**
     * Attempts to obtain user location to display on the map.
     *
     * @param radius search radius in miles
     * @returns a Promise containing user location
     */
    public async getUserLocation(radius: number = this.DEFAULT_RADIUS): Promise<Location> {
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
                        radius,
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
    public async geocodeLocation(searchPayload: SearchEventPayload): Promise<Location | undefined> {
        if (!this.geocoder) {
            const { Geocoder } = (await importLibrary("geocoding")) as google.maps.GeocodingLibrary;
            this.geocoder = new Geocoder();
        }

        this.logger.debug(`Geocoding location for ${searchPayload.location}`);
        const { results } = await this.geocoder.geocode({
            address: searchPayload.location.trim(),
            region: "us",
        });

        const match = results?.[0];
        if (!match?.geometry?.location) {
            this.logger.warn(`${searchPayload.location} not found. Returning undefined.`);
            return undefined;
        }

        const broadTypes = new Set(["administrative_area_level_1", "country"]);
        const isBroadRegion = match.types.some((t) => broadTypes.has(t));

        return {
            formattedAddress: match.formatted_address,
            location: match.geometry.location,
            viewport: match.geometry.viewport,
            isBroadRegion,
            radius: searchPayload.radius || this.DEFAULT_RADIUS,
        };
    }

    /**
     * Searches for the place requested by the user. This method should be used for testing, as a test token cannot use the Geocoding library
     * NOTE: favor geocodeLocation() over this as it is cheaper.
     * TODO: deprecate this method (or remove it)
     *
     * @param query - requested place to search for
     * @returns a Promise containing the search result or undefined
     */
    public async searchPlace(searchPayload: SearchEventPayload): Promise<Location | undefined> {
        if (!this.placesLib) {
            this.placesLib = (await importLibrary("places")) as google.maps.PlacesLibrary;
        }

        this.logger.debug(
            `Searching for place ${searchPayload.location}, radius=${searchPayload.radius}`,
        );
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
            formattedAddress:
                match.formattedAddress ?? match.displayName ?? searchPayload.location!, // maybe shouldn't coerce truthiness
            location: match.location,
            viewport: match.viewport ?? undefined,
            isBroadRegion,
            radius: searchPayload.radius || this.DEFAULT_RADIUS,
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
    public showSearchRadius(
        center: google.maps.LatLng | google.maps.LatLngLiteral,
        radiusMiles: number,
    ): void {
        if (!this.map) {
            return;
        }

        const radiusMeters = radiusMiles * this.METERS_IN_MILE;

        if (!this.searchCircle) {
            this.searchCircle = new google.maps.Circle({
                map: this.map,
                center,
                radius: radiusMeters,
                strokeColor: THEME_COLORS.circleStroke,
                strokeOpacity: 0.6,
                strokeWeight: 2,
                fillColor: THEME_COLORS.circleFill,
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

    /**
     * Creates new pins for every church that is returned after searching and filtering based on denomination filter.
     * This method renders custom pins to match the overall style of the app.
     *
     * @param churches resultant churches after filtering by denomination
     * @returns void
     */
    public async renderChurches(churches: ChurchSearchResult[]): Promise<void> {
        if (!this.map) {
            return;
        }

        // lazy-load Google Mpas Marker library once
        if (!this.markerLib) {
            this.markerLib = (await importLibrary("marker")) as google.maps.MarkerLibrary;
        }

        this.clearChurches();

        const { AdvancedMarkerElement } = this.markerLib;

        const groups = this.groupChurchesByLocation(churches);

        for (const group of groups) {
            const isSharedLocation = group.length > 1;
            const primaryChurch = group[0];

            // create custom pin element
            const pin = createChurchPinElement({
                denomination: primaryChurch.denomination,
                sharedCount: group.length,
            });

            // create Google maps marker element
            const marker = new AdvancedMarkerElement({
                map: this.map,
                position: primaryChurch.location,
                title: isSharedLocation
                    ? `${group.length} congregations at ${primaryChurch.address}`
                    : `${primaryChurch.name} (${primaryChurch.denomination})`,
                content: pin.element,
                gmpClickable: true, // required to intercept clicks
            });

            marker.addEventListener("gmp-click", () => {
                if (!this.activeInfoWindow || !this.map) {
                    return;
                }

                this.setActivePin(pin, marker);
                this.activeInfoWindow.setHeaderContent(this.buildInfoWindowHeader(group));
                this.activeInfoWindow.setContent(this.buildInfoWindowContent(group));
                this.activeInfoWindow.open({ anchor: marker, map: this.map });
            });

            this.churchMarkers.push(marker);
        }
    }

    /**
     * In the event that churches share the same location, they will be grouped by location in order to display the correct pin type on the map.
     *
     * @param churches resultant churches from filtering
     * @returns a map of churches grouped by location
     */
    private groupChurchesByLocation(churches: ChurchSearchResult[]): ChurchSearchResult[][] {
        const groups = new Map<string, ChurchSearchResult[]>();

        for (const church of churches) {
            const key = `${church.location.lat.toFixed(5)},${church.location.lng.toFixed(5)}`;
            const existing = groups.get(key);

            if (existing) {
                existing.push(church);
            } else {
                groups.set(key, [church]);
            }
        }

        return Array.from(groups.values());
    }

    /**
     * Builds a header for the info window popup on the map based on church information.
     *
     * @param group church group
     * @returns an HTMLElement containing header information for info window
     */
    private buildInfoWindowHeader(group: ChurchSearchResult[]): HTMLElement {
        const header = document.createElement("div");
        header.style.cssText = [
            "display: flex",
            "align-items: center",
            "gap: 8px",
            "padding-right: 4px",
        ].join(";");

        if (group.length === 1) {
            const badge = document.createElement("span");
            badge.textContent = group[0].denomination;
            badge.style.cssText = [
                `background: ${THEME_COLORS.primarySoft}`,
                `color: ${THEME_COLORS.primary}`,
                "font-size: 12px",
                "font-weight: 700",
                "padding: 2px 8px",
                "border-radius: 999px",
            ].join(";");
            header.appendChild(badge);
        } else {
            const sharedBadge = document.createElement("span");
            sharedBadge.textContent = `${group.length} Congregations · Shared Space`;
            sharedBadge.style.cssText = [
                `background: ${THEME_COLORS.rubricSoft}`,
                `color: ${THEME_COLORS.rubric}`,
                "font-size: 12px",
                "font-weight: 700",
                "padding: 2px 8px",
                "border-radius: 999px",
            ].join(";");
            header.appendChild(sharedBadge);
        }

        const distance = document.createElement("span");
        distance.textContent = `${group[0].distanceMiles} mi`;
        distance.style.cssText = [
            "font-size: 12px",
            `color: ${THEME_COLORS.textMuted}`,
            "font-style: italic;",
        ].join(";");

        header.append(distance);

        return header;
    }

    /**
     * Builds the main body of the info window popup containing church details.
     *
     * @param group church group
     * @returns an HTMLElement with church information
     */
    private buildInfoWindowContent(group: ChurchSearchResult[]): HTMLElement {
        const container = document.createElement("div");

        // parent container
        container.style.cssText = [
            "padding: 4px 2px",
            `color: ${THEME_COLORS.textPrimary}`,
            "line-height: 1.45",
            "min-width: 230px",
            "max-height: 280px",
            "overflow-y: auto",
        ].join(";");

        const first = group[0];

        // combine churches together if there are two or more churches
        if (group.length > 1) {
            const sharedAddress = document.createElement("p");
            sharedAddress.textContent = `${first.address}, ${first.city}, ${first.state} ${first.zip}`;
            sharedAddress.style.cssText = [
                "margin: 0 0 10px",
                "font-size: 13px",
                `color: ${THEME_COLORS.textSecondary}`,
                "padding-bottom: 8px",
                `border-bottom: 1px solid ${THEME_COLORS.border}`,
            ].join(";");
            container.appendChild(sharedAddress);
        }

        // Creates info for each church in the group to display in the info window
        group.forEach((church, index) => {
            const item = document.createElement("div");
            if (index > 0) {
                item.style.cssText = [
                    "margin-top: 10px",
                    "padding-top: 10px",
                    `border-top: 1px solid ${THEME_COLORS.border}`,
                ].join(";");
            }

            // denomination tag
            if (group.length > 1) {
                const denomTag = document.createElement("span");
                denomTag.textContent = church.denomination;
                denomTag.style.cssText = [
                    "display: inline-block",
                    `margin-bottom: 4px; background: ${THEME_COLORS.primarySoft}`,
                    `color: ${THEME_COLORS.primary}`,
                    "font-size: 11px",
                    "font-weight: 700",
                    "padding: 1px 7px",
                    "border-radius: 999px",
                ].join(";");
                item.appendChild(denomTag);
            }

            // church name
            const title = document.createElement("h3");
            title.textContent = church.name;
            title.style.cssText = [
                "margin: 0 0 4px",
                "font-size: 16px",
                "font-weight: 600",
                `color: ${THEME_COLORS.textPrimary}`,
                `font-family: ${THEME_FONTS.heading}`,
            ].join(";");
            item.appendChild(title);

            // church address
            if (group.length === 1) {
                const address = document.createElement("p");
                address.textContent = `${church.address}, ${church.city}, ${church.state} ${church.zip}`;
                address.style.cssText = [
                    "margin: 0 0 6px",
                    "font-size: 14px",
                    `color: ${THEME_COLORS.textSecondary}`,
                ].join(";");
                item.appendChild(address);
            }

            // service time(s)
            if (church.serviceTimes) {
                const times = document.createElement("p");
                times.textContent = church.serviceTimes;
                times.style.cssText = [
                    "margin: 0 0 6px",
                    "font-size: 13px",
                    `color: ${THEME_COLORS.rubric}`,
                    "font-weight: 500;",
                ].join(";");
                item.appendChild(times);
            }

            // church website link
            if (church.website) {
                const normalizedUrl = /^https?:\/\//i.test(church.website)
                    ? church.website
                    : `https://${church.website}`;

                const link = document.createElement("a");
                link.href = normalizedUrl;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "Visit Congregation Website →";
                link.style.cssText = [
                    "display: inline-block",
                    "font-size: 13px",
                    "font-weight: 600",
                    `color: ${THEME_COLORS.primary}`,
                    "text-decoration: none",
                    `border-bottom: 1px solid ${THEME_COLORS.primary}`,
                ].join(";");
                item.appendChild(link);
            }
            container.appendChild(item);
        });

        return container;
    }

    /**
     * Clears active pin state
     */
    private clearActivePin(): void {
        if (this.activePin) {
            this.activePin.setActive(false);
            this.activePin = null;
        }
        if (this.activeMarker) {
            this.activeMarker.zIndex = null;
            this.activeMarker = null;
        }
    }

    /**
     * Sets selected pin to active state
     *
     * @param pin selected pin
     * @param marker marker that was selected
     */
    private setActivePin(
        pin: ChurchPinHandle,
        marker: google.maps.marker.AdvancedMarkerElement,
    ): void {
        this.clearActivePin();
        this.activePin = pin;
        this.activeMarker = marker;

        pin.setActive(true);
        marker.zIndex = 1000;
    }

    /**
     * Clears church markers from the map
     */
    public clearChurches(): void {
        this.clearActivePin();
        this.activeInfoWindow?.close();
        for (const marker of this.churchMarkers) {
            google.maps.event.clearInstanceListeners(marker);
            marker.map = null;
        }
        this.churchMarkers = [];
    }

    /**
     * clears state and tears down
     */
    public destroy(): void {
        this.clearChurches();
        this.clearSearchRadius();
        this.map = null;
    }
}

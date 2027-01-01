import type { DenominationId } from "@/constants/denominations";

export interface LatLng {
    lat: number;
    lng: number;
}

export interface Church {
    id: string;
    name: string;
    denomination: DenominationId;
    address: string;
    city: string;
    state: string;
    zip: string;
    location: LatLng;
    website?: string;
    serviceTimes?: string;
}

export interface ChurchSearchQuery {
    location: LatLng;
    radiusMiles: number;
    denominations: DenominationId[];
}

export interface ChurchSearchResult extends Church {
    distanceMiles: number;
}

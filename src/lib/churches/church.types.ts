export type Denomination =
    | "Reformed Presbyterian Church in North America"
    | "Presbyterian Church in America"
    | "Orthodox Presbyterian Church"
    | "Reformed Baptist"
    | "Nondenominational";

export interface Church {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    coordinates: {
        lat: number;
        lng: number;
    };
    denomination?: string;
    serviceTimes?: string[];
    website?: string;
}

export interface ChurchSearchCriteria {
    bounds?: google.maps.LatLngBoundsLiteral;
    center?: google.maps.LatLngLiteral;
    radiusMiles?: number;
    denomination?: string;
}

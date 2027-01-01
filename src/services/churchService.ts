import { CHURCHES } from "@/data/churches";
import { Logger } from "@/lib/Logger";
import type { ChurchSearchQuery, ChurchSearchResult, LatLng } from "@/types/church.types";

const logger = new Logger("churchService");
const EARTH_RADIUS_MILES = 3958.8;

function toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
}

/**
 * Calculates the straight-line distance (in miles) between two lat/lng coordinates.
 *
 * @param a starting position
 * @param b ending position
 * @returns distance in miles between point a and point b.
 */
export function calculateDistanceMiles(a: LatLng, b: LatLng): number {
    const dLat = toRadians(b.lat - a.lat);
    const dLng = toRadians(b.lng - a.lng);

    const sinLat = Math.sin(dLat / 2);
    const sinLng = Math.sin(dLng / 2);

    const h =
        sinLat * sinLat + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * sinLng * sinLng;

    return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

/**
 * Finds churches matching the selected denominations within `radiusMiles` of `location`,
 * sorted from closest to farthest.
 *
 * @param query search query
 * @returns search results that satisfy the query
 */
export async function findChurches(query: ChurchSearchQuery): Promise<ChurchSearchResult[]> {
    const allowedDenominations = new Set(query.denominations);

    const matches = CHURCHES.filter((church) => allowedDenominations.has(church.denomination))
        .map((church) => ({
            ...church,
            distanceMiles: Number(
                calculateDistanceMiles(query.location, church.location).toFixed(1),
            ),
        }))
        .filter((church) => church.distanceMiles <= query.radiusMiles)
        .sort((a, b) => a.distanceMiles - b.distanceMiles);

    logger.info(
        `Found ${matches.length} churches within ${query.radiusMiles} mi`,
        matches.map((c) => `${c.name} (${c.distanceMiles} mi)`),
    );

    return matches;
}

import { Denomination } from "@/lib/churches/denominations";
import { z } from "astro/zod";

const baseFilterSchema = z.object({
    radius: z.coerce
        .number({ message: "Please enter a valid number (0-100)."})
        .min(0)
        .max(100, "Radius cannot exceed 100 miles.")
        .default(10),
    denominations: z
        .array(z.enum(Denomination))
        .min(1, "Select at least one denomination.")
});

export const manualSearchSchema = baseFilterSchema.extend({
    location: z
        .string()
        .trim()
        .min(2, "Please enter an address, city, state, or ZIP code.")
        .max(150, "Location is too long (max 150).")
});

export const geolocationSearchSchema = baseFilterSchema;

export type ManualSearchInput = z.infer<typeof manualSearchSchema>;
export type GeolocationSearchInput = z.infer<typeof geolocationSearchSchema>;
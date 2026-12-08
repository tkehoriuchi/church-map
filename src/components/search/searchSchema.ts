import { z } from "astro/zod";

const baseFilterSchema = z.object({
    radius: z.coerce.number().min(1).max(100).default(10),
    // denomination: z
    //     .string()
    //     .trim()
    //     .transform((val) => (val === "" ? undefined : val))
    //     .optional(),
});

export const manualSearchSchema = baseFilterSchema.extend({
    location: z
        .string()
        .trim()
        .min(2, "Please enter an address, city, state, or ZIP code.")
        .max(150, "Location is too long")
});

export const geolocationSearchSchema = baseFilterSchema;

export type ManualSearchInput = z.infer<typeof manualSearchSchema>;
export type GeolocationSearchInput = z.infer<typeof geolocationSearchSchema>;
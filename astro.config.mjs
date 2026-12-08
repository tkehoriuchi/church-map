// @ts-check
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

// https://astro.build/config
export default defineConfig({
    vite: {
        plugins: [tailwindcss()],
    },
    fonts: [
        {
            provider: fontProviders.google(),
            name: "EB Garamond",
            cssVariable: "--font-heading",
            styles: ["normal", "italic"],
        },
        {
            provider: fontProviders.google(),
            name: "Crimson Pro",
            cssVariable: "--font-body",
            styles: ["normal", "italic"]
        }
    ],
});

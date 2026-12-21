import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
    // Ignore patterns
    {
        ignores: ["dist/**", ".astro/**", "node_modules/**", "**/*.d.ts", ".github/**"],
    },

    // Global settings
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            "no-console": ["error", { allow: ["error"] }],
        },
    },

    // JavaScript
    {
        files: ["**/*.{js,mjs,cjs}"],
        extends: [js.configs.recommended],
    },

    // TypeScript
    {
        files: ["**/*.ts"],
        extends: [js.configs.recommended, tseslint.configs.recommended],
        rules: {
            "no-undef": "off",
            "@typescript-eslint/no-explicit-any": "off",
        },
    },

    // Astro
    ...astro.configs.recommended,

    // TypeScript support inside Astro components
    {
        files: ["**/*.astro"],
        languageOptions: {
            parserOptions: {
                parser: tseslint.parser,
            },
        },
    },
]);

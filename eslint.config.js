import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import prettier from "eslint-plugin-prettier";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

// parsers
const tsParser = tseslint.parser;
const astroParser = astro.parser;

export default defineConfig([
    // Global config
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
    },

    // Base configs
    js.configs.recommended,
    tseslint.configs.recommended,

    // Prettier config
    {
        plugins: {
            prettier: prettier,
        },
        rules: {
            // disable warnings, since prettier should format on save
            "prettier/prettier": "off",
        },
    },

    // astro setup
    astro.configs.recommended,
    {
        files: ["**/*.{ts}"],
        languageOptions: {
            parser: astroParser,
            parserOptions: {
                parser: tsParser,
                extraFileExtensions: [".astro"],
                sourceType: "module",
                ecmaVersion: "latest",
                project: "./tsconfig.json",
            },
        },
        rules: {
            "no-undef": "off",
            "@typescript-eslint/no-explicit-any": "off",
        },
    },

    // Ignore patterns
    {
        ignores: ["dist/**", "**/*.d.ts", ".github"],
    },
]);

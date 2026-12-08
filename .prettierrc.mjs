/** @type {import("prettier").Config} */
export default {
    printWidth: 120,
    useTabs: false,
    tabWidth: 4,
    singleQuote: false,
    plugins: ["prettier-plugin-astro", "prettier-plugin-tailwindcss", "@ianvs/prettier-plugin-sort-imports"],
    overrides: [
        {
            files: ["**/*.astro"],
            options: {
                parser: "astro",
            },
        },
    ],
    importOrder: ["<BUILTIN_MODULES>", "<THIRD_PARTY_MODULES>", "", "^@/(.*)$", "", "^[./]"],
    importOrderParserPlugins: ["typescript", "decorators-legacy"],
};

export default {
    extends: ["stylelint-config-standard", "stylelint-config-html/astro"],
    overrides: [
        {
            files: ["**/*.astro"],
            customSyntax: "postcss-html",
        },
    ],
};

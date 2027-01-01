export const THEME_COLORS = {
    // Backgrounds & Surfaces
    bgPage: "#faf8f5",
    bgSurface: "#fdfcfa",
    bgSubtle: "#f3eee4",

    // Typography
    textPrimary: "#1c1917",
    textSecondary: "#57534e",
    textMuted: "#78716c",
    textInverse: "#fdfcfa",

    // Borders
    border: "#e2dbd0",
    borderStrong: "#c9bfae",

    // Primary Brand Accent (Deep Westminster Navy)
    primary: "#1e3a5f",
    primaryHover: "#162c49",
    primarySoft: "#e8eef5",

    // Secondary & Confessional Accents (Antique Brass & Deep Oxblood)
    accent: "#9a7b3e",
    accentDark: "#6b4e16",
    accentSoft: "#f6f0e2",
    rubric: "#6e2126",
    rubricDeep: "#4a151b",
    rubricSoft: "#f7ebeb",

    // Semantic Status
    error: "#8c2d2d",
    errorSoft: "#f9ebeb",
    success: "#2c5e43",
    info: "#1e3a5f",

    // Map Radius colors
    circleStroke: "#2563ed",
    circleFill: "#3b82f6",
} as const;

export const THEME_FONTS = {
    heading: "var(--font-heading), Georgia, serif",
    body: 'var(--font-body), Georgia, "Times New Roman", serif',
} as const;

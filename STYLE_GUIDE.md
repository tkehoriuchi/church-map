# Church Map — Styling and Color Scheme

## Authority and scope

- This document is the canonical styling reference for the project.
- `src/styles/global.css` and the scoped `<style>` blocks in `src/**/*.astro` are the source of truth for exact values.
- This document explains the current design system and component styling. It does not describe planned styling.
- If this document conflicts with the source CSS, inspect the CSS and update this document in the same change.
- The architecture and repository behavior are documented in `AGENTS.md`.

## Visual direction

The interface uses a classic Reformed/theological-book aesthetic:

- Warm alabaster and parchment surfaces.
- Deep Westminster navy for primary actions and selected controls.
- Antique brass for presets and warm emphasis.
- Rubric oxblood for heading emphasis and error states.
- Serif typography: EB Garamond for headings and Crimson Pro for body text.

The project does not currently implement a dark theme.

## Typography

Astro font configuration in `astro.config.mjs` defines:

- `--font-heading`: EB Garamond
- `--font-body`: Crimson Pro

`Layout.astro` injects both fonts through `<Font>` components.

Global typography:

- `html`, `body`: `var(--font-body), Georgia, serif`
- Body font size: `17px`
- Body line height: `1.5`
- Body text rendering: `-webkit-font-smoothing: antialiased`
- `h1`, `h2`, `h3`: `var(--font-heading), Georgia, serif`
- Inputs, buttons, selects, and textareas inherit the current font.

The root HTML has `class="font-serif"`, but the visual typography is primarily controlled by the font CSS variables and global font-family rules.

## Global color tokens

All shared color values are custom properties in `src/styles/global.css`.

### Backgrounds and surfaces

```css
--color-bg-page: #faf8f5;
--color-bg-surface: #fdfcfa;
--color-bg-subtle: #f5f1e8;
```

- Page: warm alabaster.
- Surface: porcelain/off-white.
- Subtle: parchment tint for chips and secondary controls.

### Text

```css
--color-text-primary: #1c1917;
--color-text-secondary: #57534e;
--color-text-muted: #57534e;
--color-text-inverse: #fdfcfa;
```

The current project uses the same hex value for secondary and muted text.

### Borders

```css
--color-border: #e5dfd3;
--color-border-strong: #c9bfae;
```

### Primary accent

```css
--color-primary: #1e3a5f;
--color-primary-hover: #162c49;
--color-primary-soft: #e8eef5;
--color-primary-ring: rgb(30 58 95 / 18%);
```

`--color-primary` is the deep Westminster navy used for primary buttons, selected denomination chips, focus borders, and information UI.

### Warm and rubric accents

```css
--color-accent: #9a7b3e;
--color-accent-soft: #f6f0e2;
--color-rubric: #6e2126;
--color-rubric-deep: #5e1b24;
--color-rubric-soft: #f7ebeb;
```

- `--color-accent` is antique brass/gold for active preset chips and warm hover emphasis.
- `--color-rubric` is oxblood for heading accent text.
- `--color-rubric-deep` and `--color-rubric-soft` are currently defined but not referenced by the current component CSS.

### Semantic colors

```css
--color-error: #8c2d2d;
--color-error-soft: #f9ebeb;
--color-success: #2c5e43;
--color-info: #1e3a5f;
```

- Error: oxblood-red for field errors, error toast, and invalid borders.
- Success: deep green for success toast.
- Info: navy for information toast.

## Shared element styling

### Inputs

`input[type="text"]`, `input[type="number"]`, and `select` use:

- Width: `100%`
- Box sizing: `border-box`
- Padding: `0.65rem 0.875rem`
- Font size: `1rem`
- Line height: `1.4`
- Text: `--color-text-primary`
- Background: `--color-bg-surface`
- Border: `1px solid --color-border-strong`
- Radius: `0.375rem`
- Transition: border, box-shadow, and background-color at `0.15s ease`

Placeholder text uses muted text and italic styling.

Hover changes the border to the primary navy.

Focus removes the native outline, changes the border to navy, and adds a `3px` ring using `--color-primary-ring`.

Number input spinners are hidden in WebKit browsers, and Firefox uses `-moz-appearance: textfield`.

### Buttons

Global button styling uses `:where(button)` so it has zero specificity:

- Background: `--color-primary`
- Text: `--color-text-inverse`
- Border: `1px solid --color-primary`
- Radius: `0.375rem`
- Padding: `0.5rem 1rem`
- Font size: `0.95rem`
- Font weight: `500`
- Cursor: `pointer`
- Transition: background and border at `0.15s ease`

Hover changes to `--color-primary-hover`.

The zero-specificity selector intentionally allows component classes to override the shared button styling without `!important`.

### Headings

`.heading-accent` applies:

- Color: `--color-rubric`
- Font style: italic

## Layout styling

`MapLayout.astro` defines the main application shell.

### Desktop and default layout

- `.app-shell`: flex column, `height: 100vh`, page background.
- `.site-header`: surface background, top border `3px solid --color-primary`, bottom border `1px solid --color-border`, padding `1.25rem 2rem`.
- `.header-inner`: flex, wraps, aligns baseline, justifies space-between, gap `0.5rem 2rem`.
- `.site-title`: margin `0`, font size `1.85rem`, line height `1.2`, letter spacing `-0.01em`, primary text.
- `.widget-container`: CSS grid, `400px 1fr`, flex `1`, `min-height: 0`.
- `.filter-container`: page background, right border `1px solid --color-border`, padding `1.75rem 2rem`, vertical scrolling.
- `.map-container`: relative, full width and height.

The `.site-subtitle` selector exists in scoped CSS but the current markup does not render that element.

### Responsive layout

At `width <= 860px`:

- `.widget-container` becomes one column and `height: auto`.
- `.filter-container` removes the right border and adds a bottom border.
- `.filter-container` disables vertical scrolling.
- `.map-container` gets `height: 500px`.

## Search and filter styling

`ChurchFilter.astro` owns the search form’s scoped styling.

### Form structure

- `.search-filter-box`: flex column, gap `0.5rem`.
- `.filter-header`: flex, centered.
- `.filter-form`: flex column, gap `0.5rem`.
- `.field-group`: flex column, gap `0.5rem`, margin-bottom `1.15rem`.
- `.field-group label`: font size `0.925rem`, weight `600`, primary text.

### Validation

The direct-child selector `.field-group.has-error > label` applies error text to the field label without affecting nested denomination chip labels.

Invalid text and number inputs receive:

- Border: `--color-error`
- Background: `--color-error-soft`

Invalid input focus receives:

- Border: `--color-error`
- Box shadow: `0 0 0 3px rgb(140 45 45 / 18%)`

`.field-error` uses:

- Margin top `0.25rem`
- Font size `0.85rem`
- Weight `500`
- Error color
- Line height `1.3`

Error paragraphs are hidden with `[hidden]`.

### Radius input

`.input-with-suffix` is a positioned flex container.

`.input-with-suffix input` adds `padding-right: 3.75rem` so the `"miles"` suffix does not overlap typed values.

`.input-suffix` is positioned at `right: 0.875rem`, uses `0.9rem`, muted text, and `pointer-events: none`.

### Denomination fieldset

- Border: `1px solid --color-border`
- Radius: `0.375rem`
- Padding: `0.875rem`
- Margin bottom: `1.25rem`
- Background: `--color-bg-surface`

The legend uses `0.925rem`, weight `600`, and primary text.

An invalid fieldset receives error border and error-soft background. Its direct legend receives error text.

### Preset chips

The preset bar:

- Flex wrap
- Gap `0.375rem`
- Margin bottom `0.875rem`
- Padding bottom `0.75rem`
- Bottom border `1px solid --color-border`

Preset buttons:

- Background: `--color-bg-subtle`
- Text: `--color-text-secondary`
- Border: `1px solid --color-border`
- Pill radius `999px`
- Padding `0.25rem 0.65rem`
- Font size `0.8rem`
- Weight `500`

Hover changes border and text to `--color-accent`.

An active preset uses:

- Background and border: `--color-accent`
- Text: `--color-text-inverse`

### Denomination chips

The denomination pool uses flex wrap and gap `0.45rem`.

Each chip:

- Inline flex, gap `0.35rem`
- Padding `0.3rem 0.7rem`
- Pill radius `999px`
- Font size `0.85rem`
- Weight `500`
- Secondary text
- Subtle parchment background
- Border `1px solid --color-border`
- Pointer cursor
- User-select disabled
- Transition: `all 0.15s ease`

The native checkbox is visually hidden with:

- Absolute position
- Opacity `0`
- Width and height `0`

The chip uses `:has(input:checked)` to apply:

- Navy background and border
- Inverse text

The chip uses `:has(input:focus-visible)` to apply a `2px` navy outline with `2px` offset.

Hover changes border and text to navy.

### Submit buttons

The submit area is a flex column with gap `0.625rem` and top margin `1.5rem`.

The manual search button uses the shared primary navy style.

The geolocation button uses:

- Surface background
- Primary navy text
- Border `1px solid --color-border-strong`

## Map styling

`ChurchMap.astro` styles the map shell and loading overlay.

- `.map-wrapper`: relative, full width and height, minimum height `500px`.
- `.map-canvas`: full width and height.
- `.map-overlay`: absolute inset `0`, z-index `10`, flex column, centered, gap `0.75rem`.
- Overlay background: `rgb(255 255 255 / 78%)`.
- Overlay has `backdrop-filter: blur(2px)`.
- Overlay text: `#1f2937`, weight `500`, italic.
- `.map-overlay[hidden]`: `display: none`.

The spinner:

- `2rem` square
- `3px` border
- Border color `#cbd5e1`
- Top border `#2563eb`
- Circular
- `spin` animation at `0.8s linear infinite`

The overlay is an accessibility live region (`aria-live="polite"`).

## Toast styling

`Toast.astro` defines the global toast.

- Fixed at `top: 1.5rem`, centered with `left: 50%`
- Z-index `9999`
- Flex, align-start, gap `0.75rem`
- Width `max-content`
- Max width `calc(100vw - 2rem)`
- Padding `0.75rem 1rem`
- Radius `0.5rem`
- Inverse text
- Font size `0.875rem`
- Weight `500`
- Line height `1.4`
- Shadow `0 4px 12px rgb(0 0 0 / 18%)`

Hidden state:

- Opacity `0`
- Visibility hidden
- Pointer events none
- Transform `translate(-50%, calc(100% + 1.5rem))`

Visible state:

- Opacity `1`
- Visibility visible
- Pointer events auto
- Transform `translate(-50%, 0)`

The transition uses:

- Transform `0.3s cubic-bezier(0.22, 1, 0.36, 1)`
- Opacity `0.25s ease`
- Visibility `0.3s`

Variant backgrounds:

- Error: `--color-error`
- Info: `--color-info`
- Success: `--color-success`

The dynamically created `.toast-list` is styled through `:global(.toast-list)` because its elements are created by TypeScript:

- Margin `0`
- Left padding `1.2rem`
- Flex column
- Gap `0.25rem`

The close button:

- Transparent background and border
- Padding `0 0.25rem`
- Inherits text color
- Font size `1.25rem`
- Line height `1`
- Opacity `0.8`

Hover removes the border/background and uses opacity `1`.

## Google Maps-specific styling

The global rule:

```css
.gm-style .gm-style-iw-c {
    font-family: var(--font-body), Georgia, serif;
}
```

The current `ChurchMapController.renderChurches()` creates InfoWindow HTML with inline styles. Those inline styles are not part of the global design tokens and are a current exception to the normal CSS architecture.

The current marker InfoWindow uses:

- A `#4b5563` address text color.
- A `#eff6ff` denomination badge background.
- A `#1d4ed8` denomination badge text.
- `#2563ed` and `#3b82f6` for the radius circle stroke and fill.

These values are local to `ChurchMapController`, not global custom properties.

## Cascade and CSS conventions

- Shared design tokens live in `src/styles/global.css`.
- Component-specific rules live in scoped `<style>` blocks in `.astro` files.
- Component classes override global `:where(button)` rules by specificity.
- Avoid `!important`.
- Use direct-child selectors where an error state should not affect nested labels.
- Use `:has()` for checked/focused chip states.
- Use `:global(...)` only for DOM created outside the Astro component’s template, such as `.toast-list`.
- Use `[hidden]` to ensure hidden UI is not displayed.
- Preserve `aria-invalid`, `aria-hidden`, `role="alert"`, `role="search"`, and `aria-live` behavior when changing styles.

## Current styling gaps

- No dark mode.
- No `prefers-reduced-motion` handling.
- No automated visual regression tests.
- No CSS test or snapshot harness.
- The current Google Maps InfoWindow markup uses inline styles and hard-coded colors.
- `--color-rubric-deep` and `--color-rubric-soft` are defined but unused.
- `--font-sans` is defined but unused by current UI styling.
- `.site-subtitle` CSS exists without matching current markup.
- The map overlay and spinner use hard-coded colors that are not global tokens.
- Tailwind is configured as a Vite plugin, but the application’s visual styling is currently handwritten CSS.

## Updating the styling system

When changing styles:

1. Prefer an existing custom property.
2. Add a new token to `src/styles/global.css` only when it is reused across components or represents a true semantic color.
3. Keep component-specific layout and state styling in the relevant `.astro` scoped style block.
4. Preserve existing focus, hover, error, hidden, and responsive behavior.
5. Update this document in the same change.
6. Run `npm run lint`, `npm run format:check`, and `npm run build`.

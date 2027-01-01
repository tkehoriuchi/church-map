# Church Map — Agent Source of Truth

## Authority and maintenance

- This file is the canonical architecture and repository guide for agents.
- The code in `src/`, `astro.config.mjs`, `tsconfig.json`, `package.json`, and the other root configuration files is the source of truth.
- The ignored `agent/` directory contains supplemental conversation/context exports. It may explain historical intent, but it is not authoritative when it conflicts with the code.
- `README.md` is still the Astro starter README and does not describe the current application.
- When behavior changes, update this file in the same change. Record current behavior, not aspirational behavior.
- Prefer focused, surgical changes. Do not “complete” a planned feature unless the task asks for it.

## Project summary

Church Map is a single-page Astro application for finding confessional/Reformed churches. The current UI has:

- A location/radius search form.
- Browser-geolocation search.
- Confessional denomination presets and individual denomination chips.
- A Google Map with location centering, a search-radius circle, and marker rendering support.
- Inline form errors and global toast notifications.

The application is currently browser-only. There is no backend, database, server-side route, API, or implemented church data service.

## Current technology

- Astro 7 (`astro` dependency `^7.4.13`).
- TypeScript in `.ts` files and Astro component scripts.
- Native `.astro` components with browser-side TypeScript modules. There is no React, Vue, Svelte, or other framework island.
- RxJS for event streams and debounced filter updates.
- Zod through `astro/zod` for form validation.
- Google Maps JavaScript API through `@googlemaps/js-api-loader`.
- Vanilla CSS with global custom properties and scoped Astro styles.
- Tailwind Vite plugin is configured, but the current application styles are handwritten CSS.
- Astro font configuration for EB Garamond and Crimson Pro.

The package requires Node `>=22.23.4`.

## Repository layout

```text
.
├── AGENTS.md                     # Canonical repository guide
├── STYLE_GUIDE.md                # Canonical styling and color reference
├── astro.config.mjs              # Vite/Tailwind plugin and Astro fonts
├── tsconfig.json                 # Astro base config, @/* alias, Google Maps types
├── package.json                  # Scripts and dependencies
├── public/                       # Static assets
└── src/
    ├── components/
    │   ├── map/
    │   │   ├── ChurchMap.astro
    │   │   ├── ChurchMapComponent.ts
    │   │   └── ChurchMapController.ts
    │   ├── search/
    │   │   ├── ChurchFilter.astro
    │   │   ├── ChurchFilterComponent.ts
    │   │   └── searchSchema.ts
    │   └── toast/
    │       ├── Toast.astro
    │       └── ToastComponent.ts
    ├── layouts/
    │   ├── Layout.astro           # HTML shell, fonts, global CSS, toast
    │   └── MapLayout.astro        # Header, filter pane, map pane
    ├── lib/
    │   ├── Logger.ts
    │   ├── eventBus.ts
    │   ├── events.ts
    │   └── churches/
    │       ├── church.types.ts
    │       ├── churchService.ts
    │       └── denominations.ts
    ├── pages/
    │   └── index.astro
    └── styles/
        └── global.css
```

The `src/components/ui/` directory described by some supplemental files does not exist. Toast components live in `src/components/toast/`.

## Runtime composition

The only route is `src/pages/index.astro`, which renders:

```text
Layout
└── MapLayout
    ├── ChurchFilter
    └── ChurchMap
```

`Layout.astro` supplies:

- The document shell and metadata.
- Astro `<Font>` instances for `--font-heading` and `--font-body`.
- `src/styles/global.css`.
- The global `Toast` component.

`MapLayout.astro` supplies a responsive two-column shell: filter/sidebar on the left and map on the right. At `860px` and below it becomes a stacked layout.

## Component pattern

The code uses a three-part pattern where applicable:

1. **Astro component (`*.astro`)**
    - Static markup and scoped CSS.
    - A small browser `<script>` instantiates a companion TypeScript class.
    - Current component cleanup is inconsistent; see “Known gaps.”

2. **Component coordinator (`*Component.ts`)**
    - Reads DOM elements.
    - Handles UI events.
    - Publishes or subscribes to application events.
    - Owns local UI state and RxJS subscriptions.

3. **SDK/controller (`*Controller.ts`)**
    - Wraps imperative Google Maps SDK calls.
    - Keeps Google Maps objects out of the event bus and application domain types.

The current map controller follows this pattern. The search component is a coordinator only. The toast component is a small event subscriber.

## Search and filter flow

`ChurchFilter.astro` renders one `<form novalidate>` with:

- A location text input.
- A radius number input, default `10`.
- A checkbox pool generated from `DENOMINATIONS`.
- Preset buttons for `all`, `naparc`, `westminster`, `threeForms`, and `baptist1689`.
- Two submit buttons:
    - `value="manual"` for location search.
    - `value="geolocation"` for browser geolocation.

`ChurchFilterComponent`:

- Reads form values with `new FormData(form)`.
- Uses `manualSearchSchema` or `geolocationSearchSchema` from `searchSchema.ts`.
- Publishes `SearchSubmittedEvent` or `UseLocationEvent`.
- Publishes `FilterUpdatedEvent` after denomination changes are debounced by 500 ms and deduplicated.
- Highlights invalid fields and sets `aria-invalid`.
- Uses `toast.error()` for validation failures.
- Resets the form on `pageshow`.

The denomination filter is currently UI-only. `FilterUpdatedEvent` is published, but no current component subscribes to it and no map query uses it.

### Validation

`src/components/search/searchSchema.ts` defines:

- `radius`: coerced number, `0..100`, default `10`.
- `denominations`: array of current denomination IDs, minimum one.
- `location`: trimmed string, length `2..150`, for manual search.

`geolocationSearchSchema` uses the base radius/denomination schema only.

The current form marks all denominations checked on initial render. A preset button updates the checked boxes and emits a debounced filter update.

## Event system

`src/lib/events.ts` defines the current event contract:

```text
EventStreamName.SEARCH_SUBMITTED -> SearchSubmittedEvent
EventStreamName.USE_LOCATION     -> UseLocationEvent
EventStreamName.SHOW_TOAST       -> ShowToastEvent
EventStreamName.FILTER_UPDATED   -> FilterUpdatedEvent
```

The exact enum string values are:

```text
SEARCH_SUBMITTED = "search:submitted"
USE_LOCATION = "useLocation"
SHOW_TOAST = "showToast"
FILTER_UPDATED = "filterUpdated"
```

Current payloads:

- `SearchSubmittedEvent`: `{ location?: string; radius?: number }`
- `UseLocationEvent`: `{ radius?: number }`
- `ShowToastEvent`: `{ message: string | string[]; variant?: "error" | "info" | "success"; durationMs?: number }`
- `FilterUpdatedEvent`: `{ denominations: string[] }`

`AppEvent` is a generic base class with a string `type`. `EventType` is a union of the four concrete events. `EventBus` owns a single `Subject<EventType>` and exposes filtered streams via `getEventStream`.

`eventBus` is a module singleton. `toast.ts` is a convenience wrapper that publishes `ShowToastEvent`.

The supplemental briefs describe a newer discriminated-union design with `StreamName` and typed denomination IDs. That design is not present in the current code. Preserve the current contract unless a task explicitly requests the refactor.

## Map behavior

`ChurchMapController` owns all Google Maps SDK state:

- `google.maps.Map`
- `google.maps.Geocoder`
- `google.maps.PlacesLibrary`
- `google.maps.MarkerLibrary`
- A reusable `google.maps.Circle`
- Advanced marker elements
- One active `google.maps.InfoWindow`

The controller calls `setOptions({ key: import.meta.env.PUBLIC_DEMO_KEY, v: "weekly" })` in its constructor. `PUBLIC_DEMO_KEY` is therefore the required Google Maps key environment variable. The repository has no checked-in `.env` example.

`mount()` imports the Maps library, creates the map at Colorado Springs (`38.8339, -104.8214`) with zoom `12`, and creates an `InfoWindow`. The default map ID is `"DEMO_MAP_ID"`.

The local `Location` contract returned by the controller is:

```ts
interface Location {
    formattedAddress: string;
    location: google.maps.LatLng;
    viewport?: google.maps.LatLngBounds;
    isBroadRegion: boolean;
    radius?: number;
}
```

### Location search

`ChurchMapComponent` subscribes to `SEARCH_SUBMITTED`. It calls `ChurchMapController.searchPlace()`.

`searchPlace()` uses `Place.searchByText()` from the Places library. It:

- Requests display name, formatted address, location, viewport, and types.
- Returns the first matching place.
- Converts it to the local `Location` shape.
- Adds the submitted radius to the result.

`ChurchMapController.geocodeLocation()` also exists and uses `google.maps.Geocoder`, but the current component does not call it. The existing comment says to favor geocoding in production; that is historical intent, not current behavior.

### Geolocation

`ChurchMapComponent` subscribes to `USE_LOCATION`. It shows `#map-overlay`, calls `getUserLocation()`, displays a toast on failure, and hides the overlay afterward.

`getUserLocation()`:

- Uses `navigator.geolocation.getCurrentPosition`.
- Sets `enableHighAccuracy: false`.
- Uses a 10-second timeout and 5-minute cache.
- Returns a local `Location` named `"My Location"`.

The geolocation event’s submitted radius is currently ignored by `ChurchMapComponent`, and `getUserLocation()` does not attach a radius. Therefore, geolocation does not currently draw the requested radius circle.

### Camera and radius

`flyTo()`:

- Clears the current search circle.
- Uses `panTo()` plus `fitBounds()` for a viewport.
- Otherwise uses `panTo()` and zoom `7`.

`showSearchRadius()`:

- Creates or updates one `google.maps.Circle`.
- Converts miles to meters using `1609.344`.
- Fits the map to the circle bounds after the map becomes idle.

`clearSearchRadius()` removes the circle from the map.

### Public API signatures

The current public method surface is:

```ts
// ChurchMapController
constructor(mapId?: string)
mount(container: HTMLElement, defaultCenter: google.maps.LatLngLiteral): Promise<void>
getUserLocation(): Promise<Location>
geocodeLocation(query: string): Promise<Location | undefined>
searchPlace(searchPayload: SearchEventPayload): Promise<Location | undefined>
flyTo(place: Location): void
clearSearchRadius(): void
showSearchRadius(
    center: google.maps.LatLng | google.maps.LatLngLiteral,
    radiusMiles: number,
): void
renderChurches(churches: Church[]): Promise<void>
clearChurches(): void
destroy(): void

// ChurchMapComponent
constructor()
init(): void
addListeners(): void

// ChurchFilterComponent
constructor(form: HTMLFormElement)
init(): void
destroy(): void

// ToastComponent
constructor(
    toastElement: HTMLElement,
    toastMessageElement: HTMLElement,
    toastCloseButton: HTMLElement,
)
init(): void
showToast(
    message: string | string[],
    variant?: "error" | "info" | "success",
    durationMs?: number,
): void
hide(): void

// EventBus
publish<T extends EventType>(event: T): void
getEventStream<K extends EventStreamName>(
    streamName: K,
): Observable<EventForStream<K>>
```

`ChurchMapComponent`’s `onSearchSubmitted()` and `onUseLocation()` methods are private. `ChurchFilterComponent`’s form parsing, validation, error rendering, and preset handlers are private.

### Church markers

`renderChurches()`:

- Imports the Marker library.
- Clears existing markers.
- Creates `AdvancedMarkerElement` instances.
- Adds click listeners that open a single `InfoWindow`.
- Uses interpolated church fields in `InfoWindow` HTML.

`renderChurches()` is currently not called by `ChurchMapComponent`, and `churchService.ts` is empty. Marker support is implemented but the application has no live church result pipeline.

## Domain and data layer

`src/lib/churches/church.types.ts` defines:

- `Denomination`: a narrow union of five human-readable denomination names.
- `Church`: ID, name, address, city, state, ZIP, coordinates, optional denomination, service times, and website.
- `ChurchSearchCriteria`: optional bounds, center, radius, and denomination.

`src/lib/churches/churchService.ts` is empty. It does not implement a mock or external data source.

`src/lib/churches/denominations.ts` is the current denomination source:

- `DENOMINATIONS` is a mutable array of 15 denomination options.
- `DenominationId` is derived from that array.
- `Denomination` is a tuple-like array suitable for Zod enum parsing.
- `CONFESSIONAL_PRESETS` groups IDs for all, NAPARC, Westminster, Three Forms, and 1689.

The exact current denomination IDs are:

```text
RPCNA, PCA, OPC, ARP, URCNA, HRC, FRCNA, CanRC, KAPC,
KPCA, PRC, RCUS, ERQ, CREC, 1689
```

The exact preset membership is:

- `all`: every ID above.
- `naparc`: every ID above except `CREC` and `1689`.
- `westminster`: `RPCNA`, `PCA`, `OPC`, `ARP`, `KAPC`, `KPCA`, `PRC`, `ERQ`, `CREC`.
- `threeForms`: `URCNA`, `HRC`, `FRCNA`, `CanRC`, `RCUS`, `ERQ`.
- `baptist1689`: `1689`.

`ERQ` belongs to both the Westminster and Three Forms preset membership because its confessional value is an array containing both traditions.

The `Denomination` type in `church.types.ts` is unrelated to the `Denomination` constant in `denominations.ts`. Do not assume the former is the current filter ID type.

## Toast and logging

`ToastComponent` subscribes to `SHOW_TOAST`, renders a string or list, applies a variant, and auto-hides after a duration. It uses an arrow wrapper for the close button, so `this` remains bound to the component.

`toast.ts` exposes `toast.error()`, `toast.info()`, and `toast.success()`.

`Logger`:

- Infers category from scope (`controller`, `service`, `store`, or component).
- Uses color badges in the browser.
- Emits `debug` only in development.
- Emits `info`, `warn`, and `error` regardless of development mode.

The current `Logger` constructor does not accept an explicit category, despite the supplemental briefs showing one.

## Styling and configuration

### CSS

See `STYLE_GUIDE.md` for the canonical styling reference, including exact tokens,
component rules, responsive behavior, and current styling exceptions.

`src/styles/global.css` defines the application’s design tokens and global element styles:

- Warm alabaster page and porcelain surfaces.
- Deep Westminster navy primary.
- Antique brass accent.
- Rubric oxblood text.
- Error, success, and info semantic colors.
- EB Garamond heading font and Crimson Pro body font.
- Global input/button reset and Google Maps InfoWindow font override.

Astro component `<style>` blocks provide scoped layout and component styling.

### Astro configuration

`astro.config.mjs` configures:

- `@tailwindcss/vite` as a Vite plugin.
- Top-level `fonts` entries for EB Garamond and Crimson Pro.
- Normal and italic styles.

The current font entries do not specify weights, unlike some supplemental examples.

### TypeScript

`tsconfig.json` extends `astro/tsconfigs/base`, not the strict preset. It configures:

- `@/*` → `src/*`.
- `google.maps` types.
- A deprecation ignore for Astro 6.

The supplemental briefs claim strict mode. The current configuration is the source of truth.

### Tooling

Package scripts:

- `npm run dev` — Astro dev server.
- `npm run build` — production build.
- `npm run preview` — preview build.
- `npm run check` — `astro check`.
- `npm run lint` — ESLint plus Stylelint.
- `npm run lint:fix` — fix ESLint and Stylelint.
- `npm run format` — Prettier write.
- `npm run format:check` — Prettier check.

The repository has no test script or test files.

## Known gaps and current inconsistencies

These are facts about the code today, not a backlog requirement:

- `churchService.ts` is empty.
- `FilterUpdatedEvent` is emitted but no component consumes it.
- `ChurchMapComponent` does not invoke `renderChurches()`.
- Geolocation ignores the submitted radius and therefore does not render a radius circle.
- `ChurchMapComponent` calls `mapController.mount()` in its constructor without awaiting it.
- `ChurchMapComponent` has no `destroy()` method and does not unsubscribe its event streams.
- `ChurchFilterComponent.destroy()` unsubscribes the filter subject, but does not remove form listeners or the `pageshow` listener.
- `ToastComponent` does not store or clean up its event subscription.
- `ChurchMapController.destroy()` exists, but `ChurchMapComponent` never calls it.
- `ChurchMapController.geocodeLocation()` is implemented but unused.
- `church.types.ts` contains a narrow `Denomination` union that is not synchronized with `DENOMINATIONS`.
- `ChurchSearchCriteria` is not used by any current code.
- `tsconfig.json` uses Astro’s base preset rather than strict mode.
- `README.md` is the default Astro starter README.
- `agent/` is ignored by Git and is supplemental only.

## Exact DOM and lifecycle boundaries

The current component scripts rely on these selectors:

- `ChurchFilter.astro` uses `document.querySelector<HTMLFormElement>("form")!` and assumes there is exactly one form. It then queries `#denomination-presets`, `#denomination-pool`, `.field-group[data-field="..."]`, `#error-...`, and `.preset-chip`.
- `ChurchMap.astro` uses `document.getElementById("map")` and expects `#map-overlay` and `#map-overlay-text`.
- `Toast.astro` uses `#toast`, `#toast-message`, and `#toast-close`.

Current lifecycle behavior:

- `ChurchFilter.astro` destroys its component on `pagehide`.
- `ChurchMap.astro` creates and initializes `ChurchMapComponent` but does not destroy it.
- `Toast.astro` creates and initializes `ToastComponent` but does not destroy it.
- There is no `astro:page-load` or `astro:before-swap` lifecycle wiring in the active code.

## Change checklist for agents

Before editing:

1. Read the relevant current source files; do not rely on `agent/` files alone.
2. Determine whether the task is a behavior change or a documentation-only change.
3. Preserve existing public contracts unless the task explicitly changes them.
4. Follow existing naming and layer boundaries:
    - `*.astro` for markup/styles.
    - `*Component.ts` for DOM/RxJS coordination.
    - `*Controller.ts` for imperative SDK access.
    - `src/lib/` for shared infrastructure and domain data.
5. Use `@/*` imports for source modules.
6. Keep Google Maps objects and SDK-specific types inside the map controller unless a task requires a deliberate boundary change.
7. Update this file when architecture or behavior changes.

For validation:

- Run `npm run check` for Astro/TypeScript diagnostics.
- Run `npm run lint` for ESLint and Stylelint.
- Run `npm run format:check` for formatting.
- Run `npm run build` for a production build.
- Add tests only if the repository gains a test harness; no test harness exists today.

## Maintenance rule

Treat this file as the durable handoff document. If this file and a supplemental `agent/` document disagree, inspect the code and update this file. Do not copy planned behavior into this file as if it were implemented.

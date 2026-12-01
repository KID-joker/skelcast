# Skelcast

Source-authored skeletons for coding agents. Mark elements directly, reuse application layouts, and determine skeleton rules during coding. The runtime only renders those rules.

Supports React 18.3+/19 and Vue 3.5+. Integration requires no skeleton compiler plugin, running business page, login, DOM scan, mounted real content, or runtime geometry inference. Form controls and editors are outside the integration scope.

## Development

Use **pnpm 11.17.0**, pinned in `package.json`, with Node.js 22.12 or later.

```sh
pnpm install
pnpm dev
```

Open the address printed in the terminal (default: `http://localhost:5173`) and choose a framework. Both examples use local images and abortable mock requests: 900 ms for the list and 1300 ms for the chart. No account or external API is needed.

- `/react/`: React StrictMode example.
- `/vue/`: Vue template example.
- **Reload list / Reload chart**: independently trigger each module's loading state.
- **Overlay preview**: draw translucent skeletons over ready content without changing requests or data.
- **Opacity**: adjust the overlay opacity.
- Working, missing, and failed image examples demonstrate the image lifecycle. Use browser network throttling to inspect loading separately from module requests.

The overlay controls only operate in development and are disabled in production builds. The standard Vue SFC plugin compiles the example components; there is no skeleton source-transform plugin.

`pnpm-lock.yaml` is the project lockfile. Use `pnpm install --frozen-lockfile` for reproducible installs.

The project registry is set in `.npmrc`. `pnpm-workspace.yaml` permits only esbuild's required dependency build script.

## Package entry points

```js
import { skList } from "skelcast";
import { SkeletonImage } from "skelcast/react"; // Or skelcast/vue.
import "skelcast/skeleton.css";                // Import once at the application entry.
```

The core entry does not import React or Vue; both are optional peer dependencies. Placeholder registries and business models belong to each application. The library provides helpers and adapters; it does not export demo data or a `skelcast/data` entry point. Its built JavaScript can be used without adopting TypeScript.

## Direct element attributes

Trace values to their request owner before adding markers. Fixed headings, descriptions, navigation and field labels remain ordinary content, including in preview. An API-returned headline or description is eligible. Template interpolation and a name such as `title` do not establish asynchronous provenance. Mark only the returned value in mixed content such as `Karma: {user.karma}`. Synchronous editor/conversion output stays unmarked; native image loading has its own lifecycle. See the [field-source rules](.agents/skills/skelcast/references/fields.md).

```jsx
<h3 data-sk="text" data-sk-loading={loading} data-sk-width="medium">
  {loading ? null : product.title}
</h3>
<p data-sk="text" data-sk-loading={loading} data-sk-lines="3">
  {loading ? null : product.description}
</p>
```

```vue
<h3 data-sk="text" :data-sk-loading="loading" data-sk-width="medium">
  {{ loading ? '' : product.title }}
</h3>
<p data-sk="text" :data-sk-loading="loading" data-sk-lines="3">
  {{ loading ? '' : product.description }}
</p>
```

No `sk()` attribute generator is needed. Attributes describe the skeleton, application containers determine layout, and shared CSS paints the placeholders. CSS cannot prevent component mounting: skip real content expressions, charts, and other complex components while loading rather than merely hiding them.

| Attribute | Behavior |
| --- | --- |
| `data-sk="text"` | Text bars; one line by default |
| `data-sk="image"` | Image region; default aspect ratio 16/9 |
| `data-sk="block"` | Default block; 12rem high by default |
| Other `data-sk` values | Fall back to the default block |
| `data-sk-loading` | Bind a boolean; only the string `true` activates loading |
| `data-sk-lines` | Presets for 1–6 lines; multiline presets use a 65% final line |
| `data-sk-width` | `short`: 40%, `medium`: 70%, `full`: 100% |
| `data-sk-shape="circle"` | Circular image with a default 1:1 ratio |
| `data-sk-align` | `center` or `end`; start alignment by default |
| `data-sk-inline="true"` | Reserve width for inline or intrinsically sized text while loading; default 12ch |
| `data-sk-scope` | Module identifier; does not propagate loading to descendants |
| `data-sk-fallback="true"` | Static default block, managed by image adapters |

A text skeleton's pseudo-element participates in normal flow, reserving height even when real text is empty. The line step uses the element's line height (`1lh`) when supported, with a 1.5em fallback. Multiple lines share one masked background instead of separate animations.

Set geometry variables on the target leaf:

| Variable | Purpose |
| --- | --- |
| `--sk-lines` | Explicit line count beyond the presets |
| `--sk-width` | Skeleton width |
| `--sk-last-width` | Final line width |
| `--sk-step` / `--sk-bar` | Line step / bar height |
| `--sk-height` | Default block height |
| `--sk-ratio` | Image aspect ratio |
| `--sk-radius` | Corner radius |
| `--sk-inline-width` | Inline placeholder width |

React exports `SkeletonStyle` from `skelcast/react` for custom CSS variables. Each marked leaf resets its geometry defaults to prevent accidental inheritance from another skeleton. Declare overrides on that leaf.

Check existing fixed dimensions, padding, line clamping, overflow, positioning, and pseudo-elements during integration. Shared CSS uses low-specificity selectors so application styles can override it. If an element already owns `::after`, cannot host a skeleton directly, or has special HTML semantics, use a suitable neutral container. Do not paint skeleton pseudo-elements on `<img>`.

## Centralized placeholder data

Each application maintains one centralized registry for placeholder fields and list counts. The agent chooses its language from the existing project:

| Application language | Registry |
| --- | --- |
| TypeScript | `skeleton.data.ts`, reusing the application's business types |
| JavaScript | `skeleton.data.js`, with optional JSDoc if the project already uses it |

Follow existing `.mjs` / `.cjs` conventions when applicable. Do not add TypeScript syntax, tooling, or `lang="ts"` to a JavaScript project just for skeleton integration.

For example, a JavaScript registry can declare:

```js
// skeleton.data.js
export const skeletonData = {
  products: {
    scope: "products",
    count: 6,
    createItem: () => ({
      id: "", title: "", description: "", cover: "",
      price: 0, enabled: false, tags: [], author: { name: "" },
    }),
    getKey: (product) => product.id,
  },
};
```

In TypeScript, annotate factories with existing business types and validate plans with `SkeletonListPlan<T>`. The runnable example is `examples/shared/skeleton.data.ts`; its `Product` interface is in `examples/shared/types.ts`. Both framework examples share those files, which are excluded from the library package. Adapt the declaration pattern to the target application's fields rather than copying the demo model.

Use `""` for strings, `0` for numbers, `false` for booleans, and `[]` for ordinary arrays. Declare nested objects needed by access paths. The agent must explicitly author nested list placeholders and legal defaults for literals, enums, and special types during coding. The runtime does not reflect types or infer object shapes. Do not fabricate truthy values to open business branches.

Factories create independent references for each item. Real example fixtures live separately in `examples/shared/data.ts`.

## List helper

```js
const rows = skList(items, loading, skeletonData.products);
// { key: string, value: Product, placeholder: boolean }[]
```

- While loading, instantiate the declared factory `count` times. Otherwise, preserve references to real items.
- A non-loading `null`, `undefined`, or empty list returns an empty list and leaves the application's empty state in control.
- Placeholder keys are deterministic, such as `sk:products:0`. Real keys use a separate prefix and business key.
- Use `row.key` for React `key` or Vue `:key`. Placeholder business IDs remain empty strings.
- Filter, sort, and transform real API data before passing it to `skList()`. Do not run placeholders through filters that remove empty values.
- The helper is stateless and does not preserve object identity between calls. Use the application's memo/computed mechanism when stable references are needed.

## Module loading and branches

Bind each module to its own request state. Combine multiple dependencies explicitly. `data-sk-scope` identifies a region without implicitly activating descendants. Background refreshes can retain existing data; the examples' reload controls deliberately demonstrate skeleton replacement.

Preserve existing `if` / `v-if` branches. Their skeletons only render after the conditions become true. Default blocks cover already-rendered unknown regions, not hidden branches. Amounts and dates are ordinary text. Do not run business formatting, navigation, or actions on placeholder values while loading.

Separate module visibility from data availability. A permission, feature or inactive-tab branch stays absent. For a visible initial-loading module whose inner business condition requires data, preserve that condition and render a neutral `data-sk="block"` fallback in its already-visible outer container. Use a known height estimate when available, otherwise the documented block default. Do not append a painted block after existing content in a populated wrapper.

The request-owning container chooses pending, ready, empty and error behavior. Completed empty/error results return to the original UI; cached refreshes can retain real content. Use one visual loading owner for a region, replacing an overlapping spinner when its skeleton/fallback is active while retaining accessible busy/status information.

Application-owned data leaves receive explicit loading/placeholder state. A default ready prop must not hide an omitted binding in an asynchronous caller. See the [boundary examples](.agents/skills/skelcast/references/integration.md#visible-module-boundaries) and [coverage/validation decisions](.agents/skills/skelcast/references/validation.md).

## Image adapters

```jsx
import { SkeletonImage } from "skelcast/react";

<SkeletonImage
  className="product-cover"
  src={product.cover}
  alt={product.title}
  moduleLoading={loading}
  imgProps={{ decoding: "async" }}
/>
```

```vue
<script setup>
import { SkeletonImage } from 'skelcast/vue';
</script>

<template>
  <SkeletonImage
    class="product-cover"
    :src="product.cover"
    :alt="product.title"
    :module-loading="loading"
    :img-props="{ decoding: 'async' }"
  />
</template>
```

React `className/style` and Vue `class/style` apply to the stable wrapper. Pass other native image attributes, styles, and events through `imgProps`. Top-level props include `srcSet`, `sizes`, `shape`, and native `loading="lazy|eager"`. Loading defaults to lazy; use eager for a primary image when appropriate.

States are `empty`, `loading`, `decoding`, `ready`, and `error`. Empty URLs omit the `src` attribute. `moduleLoading || pending` shows the animated skeleton; missing images and loading/decoding failures use a static default block. Images remain mounted to load normally and stay hidden until ready. Cached images still pass through decoding. Resource changes replace the image node and clean up old listeners so obsolete decode results cannot update the new resource. `naturalWidth` only checks resource validity; it never determines skeleton geometry.

Both adapters export `useSkeletonImage()` for existing containers. React returns `{ imageRef, state, pending, failed }`. Vue accepts a resource getter/ref and returns refs with those names. Bind the wrapper states, image marker, and resource-dependent key yourself when using these hooks; see the component implementations.

Prefer composing these APIs into application-owned shared image/avatar components, then check nested lists and other consumers. A cover image adapter does not cover native member avatars elsewhere in the same card. Third-party components need a usable image ref/lifecycle contract or a controlled replacement/fallback; no runtime DOM scanning is performed. Standalone images can omit `moduleLoading` and rely on their native resource lifecycle.

## One root animation

`skeleton.css` runs one skeleton animation on the document root. Its keyframes only change the inheritable registered property `--sk-phase`. Every skeleton reads that phase and the same gradient parameters. Elements and pseudo-elements have no independent animation, so late mounts join the current phase.

Global theme variables are `--sk-base` and `--sk-highlight`, with system dark-mode defaults. Reduced-motion preferences use a static phase. For engines without registered-property interpolation, set `data-sk-motion="off"` on the document root.

Do not toggle the root animation with module loading. If the application already animates the document root, merge its animation list. A shared temporal phase does not create a spatially continuous highlight across differently sized elements or eliminate descendant style and paint costs.

## Translucent overlay preview

Preview requires both a development environment and an HTTP(S) page on `localhost`, IPv4 loopback (`127.0.0.0/8`), or IPv6 loopback (`[::1]`). LAN addresses and remote domains are blocked. The library checks Vite's `import.meta.env.DEV`/`PROD` and, when available, `process.env.NODE_ENV`; production takes precedence, and unrecognized environments are disabled. Production builds cannot enable preview even with `enabled: true` or a valid URL parameter. The same restrictions apply to `setSkeletonPreview()` and the React/Vue adapters.

For URL-controlled development preview:

```ts
import { createSkeletonPreviewController } from "skelcast/preview";

const preview = createSkeletonPreviewController({
  enabled: import.meta.env.DEV,
  // subscribe: notify => subscribeToAppNavigation(notify),
});

// For a Vite development entry; framework adapters handle component teardown.
if (import.meta.hot) import.meta.hot.dispose(preview.dispose);

// preview.sync();    // After programmatic navigation without a subscription.
// preview.dispose(); // When the development owner is removed or replaced.
```

`?sk-preview=0.3` enables 30% opacity; `1` is opaque and `0` is transparent. Missing, empty, non-finite and out-of-range values disable preview and restore the pre-controller inline opacity. With hash routing, place the query before `#`, or supply a `getSearch()` callback for the router's search string. `parameter` overrides the default query key.

Native back/forward (`popstate`) and hash navigation trigger synchronization. A router's `pushState` navigation does not emit `popstate`: supply `subscribe(sync) => unsubscribe` or call `sync()` after its navigation completes. The controller does not patch browser history or depend on a routing library.

Use `root` to scope the overlay. The local address check uses that root's own document. A root has one controller; do not mix imperative preview writes with it. `dispose()` is idempotent, removes listeners/subscriptions, releases ownership and restores the root's previous preview attribute and inline opacity, including CSS priority. `enabled` is an explicit opt-in: false, production, or a non-local page performs no preview URL reads, subscriptions or DOM mutations. SSR without a root is inert; create controllers after mounting if server rendering is used.

React and Vue export lifecycle adapters from their respective entry points:

```tsx
import { useSkeletonPreview } from "skelcast/react";

// In the application shell. Keep callback options stable across React renders.
useSkeletonPreview({ enabled: development, subscribe: subscribeToNavigation });
```

```ts
import { useSkeletonPreview } from "skelcast/vue";

// In setup. Accepts an options object, ref or getter; changes replace the owner.
useSkeletonPreview(() => ({ enabled: development.value, subscribe: subscribeToNavigation }));
```

The application supplies `subscribeToNavigation`, returning the unsubscribe function from its existing router. React handles effect cleanup and StrictMode; Vue starts on mount and disposes on unmount. Both release the previous controller when options such as its root change. The included examples use these adapters with a controlled search getter backed by the existing toolbar, rather than changing the browser URL.

For manually owned controls, `setSkeletonPreview(enabled, { root, opacity })` remains available from `skelcast/preview`. This low-level API does not subscribe to navigation or own lifecycle cleanup.

Preview only changes a root attribute and opacity variable. It does not scan elements, read geometry, change loading, inject placeholder lists, or duplicate business components. The overlay ignores pointer events.

Only ready content receives absolutely positioned overlays. Active placeholders and static fallbacks keep their normal space reservation. Preview inspects currently rendered content; it does not simulate placeholder counts, hidden branches, or the overall height of an initial loading page.

## Agent integration skill

The project skill lives at `.agents/skills/skelcast/SKILL.md` and can be invoked as `$skelcast` in this repository. To use it elsewhere, copy the skill directory into the target project's `.agents/skills/`. The Skill supplies declaration patterns; the agent must still create that application's runtime registry as `skeleton.data.ts` or `skeleton.data.js`, matching its language and module conventions.

The skill guides source inspection and direct edits to templates, styles, types, requests, and components without requiring a running business page. It does not authorize changes to unrelated pages. Keep project documentation, instructions, comments, and explanatory example copy in English, and use pnpm for project commands.

For multi-module/application-wide tasks, its [coverage and validation reference](.agents/skills/skelcast/references/validation.md) records request owners, existing branches, list/image ownership and checked outcomes. Narrow tasks remain narrow; static content and excluded controls are classified explicitly. Initial loading, image lifecycle and ready overlays are separate acceptance criteria, and a successful example must not certify unintegrated routes.

## Validation and builds

```sh
pnpm check                      # Types, state/adapter tests, library and example builds.
pnpm exec playwright install chromium # First browser test run, if not installed.
pnpm test:browser               # Isolated CSS, image, preview and request-state fixtures.
pnpm test:acceptance            # React/Vue HTTP four-state acceptance and rejection tests.
```

Use an installed Chrome with `SKELCAST_BROWSER_CHANNEL=chrome pnpm test:browser`.

Real-world React and Vue application validation, source patches, results, and reproduction steps are recorded in [integration/real-world/README.md](integration/real-world/README.md).

The [page-by-page audit](integration/real-world/audit/REPORT.md) records coverage and integration gaps across both applications, including pages outside the selected test modules.

Browser fixtures verify empty-text geometry, default blocks, responsive layout, root animation count, late-mount phase inheritance, independent loading, layout-preserving overlays, reduced motion, and native image decoding/cache/error behavior.

The skill includes an optional [Playwright acceptance helper](.agents/skills/skelcast/references/validation.md#executable-acceptance) for source-reviewed field selectors and static/control exclusions. Tests hold actual requests, check returned values, distinguish empty/error results and exercise retry. They also reject static mislabeling, placeholder actions, invisible painters and stranded loading. The helper is test-only and ships inside the skill; it adds no production entry point or runtime field discovery. A pass covers the supplied scope and states, not every route automatically.

```sh
pnpm build          # dist/: JavaScript, TypeScript declarations, and shared CSS.
pnpm build:examples # examples/dist/.
```

Source analysis alone cannot guarantee exact geometry that depends on real text length, unknown image ratios, server-provided layout parameters, or virtual-list measurements. Reuse existing estimates where available; otherwise fall back to a default block within a rendered container.

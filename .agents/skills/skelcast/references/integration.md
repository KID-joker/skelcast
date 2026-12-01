# Integration Protocol

## Shared attributes

| Attribute | Values / purpose |
| --- | --- |
| `data-sk` | `text`, `image`, or `block`; unknown values use a default block |
| `data-sk-loading` | Bind a boolean; CSS only matches the string `true` |
| `data-sk-lines` | Presets for 1–6 lines; use `--sk-lines` for larger counts |
| `data-sk-width` | `short`: 40%, `medium`: 70%, `full`: 100% |
| `data-sk-shape` | `rect` or `circle` |
| `data-sk-align` | `center` or `end`; start alignment by default |
| `data-sk-inline` | `true` reserves inline placeholder width while loading; default 12ch |
| `data-sk-scope` | Module identifier; does not propagate loading |

Defaults are a 12rem block, a 16/9 image ratio, and a 65% final line for multiline presets. Override `--sk-height`, `--sk-ratio`, `--sk-width`, `--sk-lines`, `--sk-step`, `--sk-last-width`, `--sk-radius`, and `--sk-inline-width` on the target leaf. Each marked element resets its local geometry defaults.

Match existing fixed dimensions explicitly. Check that line clamping and overflow do not clip the intended skeleton. Preserve an appropriate positioning container for overlays. Elements already using `::after` need a neutral container.

## Visible module boundaries

Keep visibility and request state separate. A false permission/feature/tab branch stays absent. Inside a visible module, preserve data-dependent business branches and use an outer fallback when they prevent initial placeholders from mounting. Resolve pending, ready, empty and error states in the application container; the library does not infer them from truthy fields.

For example, `initialPending` below comes from the existing request state, while `canRenderDetails` is the original business condition:

```jsx
<section aria-busy={initialPending}>
  {initialPending && !canRenderDetails && (
    <div data-sk="block" data-sk-loading="true" style={{ '--sk-height': '12rem' }} />
  )}
  {canRenderDetails && <Details data={data} loading={initialPending} />}
</section>
```

```vue
<section :aria-busy="initialPending">
  <div v-if="initialPending && !canRenderDetails" data-sk="block" data-sk-loading="true"
    style="--sk-height: 12rem" />
  <Details v-if="canRenderDetails" :data="data" :loading="initialPending" />
</section>
```

Reuse a known height instead of the default when available. The block is a neutral leaf; do not append a painted block to a wrapper containing the same visible content. Remove the original spinner for that covered state, retaining accessible busy/status information. Completed empty/error states return to the original UI. Cached refreshes may keep existing content. In TypeScript React code, use `SkeletonStyle` for custom CSS variables.

See [validation.md](validation.md) for scope inventory, shared-component contracts and applicable state-transition checks.

## Lists

Declare factories and list plans in one application-owned registry: `skeleton.data.ts` for TypeScript, or `skeleton.data.js` for JavaScript. Follow existing `.mjs` / `.cjs` conventions where applicable. The library has no `skelcast/data` export. This repository's runnable demo registry and `Product` model live only under `examples/shared/`.

The Skill describes the pattern; it does not replace the application's runtime registry. Infer fields from component access paths and request code, using existing types or JSDoc where available. Never introduce TypeScript tooling or annotations into a JavaScript project.

For a JavaScript application, create a plain module:

```js
// skeleton.data.js
export const skeletonData = {
  products: {
    scope: "products",
    count: 6,
    createItem: () => ({ id: "", title: "", price: 0, enabled: false }),
    getKey: (item) => item.id,
  },
};
```

For TypeScript, reuse the application's business model and check the plan:

```ts
// skeleton.data.ts
import type { SkeletonListPlan } from "skelcast";
import type { Product } from "./types.js";

export const skeletonData = {
  products: {
    scope: "products",
    count: 6,
    createItem: (): Product => ({ id: "", title: "", price: 0, enabled: false }),
    getKey: (item: Product) => item.id,
  } satisfies SkeletonListPlan<Product>,
};
```

These fields illustrate the declaration pattern: adapt them to the application's actual model, including any required nested fields. Keep all inference in the coding stage; runtime behavior is identical in either language.

`skList(items, loading, plan)` returns `{ key, value, placeholder }[]`. A completed empty list continues into the application's existing empty-state logic.

```jsx
import { skList } from "skelcast";
import "skelcast/skeleton.css"; // Import once at the application entry.

const rows = skList(items, loading, skeletonData.products);
return rows.map((row) => (
  <article key={row.key} className="existing-card">
    <h3 data-sk="text" data-sk-loading={row.placeholder}>
      {row.placeholder ? null : row.value.title}
    </h3>
  </article>
));
```

```vue
<script setup>
import { computed } from 'vue';
import { skList } from 'skelcast';
const rows = computed(() => skList(props.items, props.loading, skeletonData.products));
</script>

<template>
  <article v-for="row in rows" :key="row.key" class="existing-card">
    <h3 data-sk="text" :data-sk-loading="row.placeholder">
      {{ row.placeholder ? '' : row.value.title }}
    </h3>
  </article>
</template>
```

Import `skeletonData` from the project's registry using its existing import conventions. Preserve the target component's language; the usage snippets above also work without TypeScript. React exports the optional `SkeletonStyle` type for custom CSS variables in TypeScript projects.

## Images

Import `SkeletonImage` from `skelcast/react` or `skelcast/vue`. Shared props are `src`, `srcSet`, `sizes`, `alt`, `moduleLoading`, `shape`, native `loading` (lazy by default), and `imgProps`. React `className/style` and Vue `class/style` apply to the stable wrapper. Put other native image attributes and handlers in `imgProps`.

```jsx
<SkeletonImage className="existing-cover" src={item.cover} alt={item.title} moduleLoading={loading} />
```

```vue
<SkeletonImage class="existing-cover" :src="item.cover" :alt="item.title" :module-loading="loading" />
```

To retain an existing container, use `useSkeletonImage()`. React accepts a resource object and returns `imageRef/state/pending/failed`; Vue accepts a resource getter/ref and returns refs with those names. Bind the ref to the actual img and follow the component implementation for wrapper state attributes and `data-sk-image="true"`. Replace the image key when resources change or otherwise prevent old node events from updating the new resource.

`moduleLoading || pending` controls animated skeletons; `!busy && failed` controls `data-sk-fallback`. Use `data-sk-state` for the image state and hide the image until ready. Native `loading="lazy"` is not the module loading state.

Integrate application-owned shared image/avatar primitives so covers, nested members and other consumers share this lifecycle. Verify actual attribute/ref forwarding. When a third-party image cannot expose the required lifecycle, use a controlled wrapper or a declared fallback instead of scanning its DOM. Pass module state explicitly through asynchronous data components; an optional ready default in a shared leaf is not evidence that its request-owning caller was integrated.

## Preview and compatibility

`setSkeletonPreview` remains the imperative API for manually owned preview controls. For URL-controlled preview, use `createSkeletonPreviewController` from `skelcast/preview`:

```ts
const preview = createSkeletonPreviewController({
  enabled: import.meta.env.DEV,
  // subscribe: notify => existingRouterSubscription(notify),
});
if (import.meta.hot) import.meta.hot.dispose(preview.dispose);
// Call preview.sync() after programmatic navigation if no subscription is supplied.
// Call preview.dispose() when the development entry is removed or replaced.
```

The default parameter is `sk-preview`; valid finite numbers from 0 to 1 enable an overlay at that opacity, including 0. Missing, empty or invalid values disable it and restore the pre-controller inline opacity. `parameter` changes the key. `root` scopes ownership; `getSearch` supplies a router's query string when it differs from the root document's `location.search`. For hash routing, place the default query before `#` or supply the appropriate getter.

Native `popstate`/`hashchange` events trigger synchronization. SPA `pushState` does not emit those events: supply `subscribe(sync) => unsubscribe` from the application's existing router, or invoke `sync()` after navigation. No History API patching is performed. A root has one controller; do not mix imperative writes with it. `dispose()` is idempotent, cancels subscriptions and restores the root's prior preview attribute and opacity (including priority). Disabled controllers and SSR without a root perform no reads, subscriptions or mutations.

React exports `useSkeletonPreview(options)` from `skelcast/react`. Use it in the application shell; it handles effect teardown and StrictMode. Keep callback options stable, for example with module-level router subscriptions or memoized getters:

```tsx
useSkeletonPreview({ enabled: development, subscribe: subscribeToNavigation });
```

Vue exports the same composable from `skelcast/vue`. Call it in `setup`, passing options, a ref, or a getter. It creates the controller on mount, replaces it when reactive options change, and disposes it on unmount:

```ts
useSkeletonPreview(() => ({ enabled: development.value, subscribe: subscribeToNavigation }));
```

The application supplies `subscribeToNavigation`, returning its router's unsubscribe function. With a location effect/watch instead of a router subscription, call a directly owned controller's `sync()` on every relevant query change. These adapters add no routing dependency. An explicit `enabled` development flag is required; passing false keeps the feature inactive in production.

Only ready content gets overlays; active placeholders and static fallbacks retain their space. A successful overlay does not certify initial-placeholder counts or hidden branches.

The sole root skeleton animation only changes `--sk-phase`. Merge existing root animation lists where needed; never toggle this clock with module loading. Engines without registered-property interpolation can use `data-sk-motion="off"` on the root. Respect reduced-motion preferences.

False branches are absent from preview. Virtual lists, unknown image ratios, and content-measured masonry cannot guarantee exact geometry: use existing estimates or a default block within a rendered container.

Use pnpm for project commands, such as `pnpm check` and `pnpm exec playwright install chromium`. Keep documentation and explanatory copy in English.

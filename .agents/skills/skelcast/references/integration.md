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

## Preview and compatibility

From a development-only entry, import `setSkeletonPreview` from `skelcast/preview` and call `setSkeletonPreview(true, { opacity: 0.45 })`. Pass false to disable. Use `root` to scope the preview and disable it when removing the controls. Only ready content gets overlays; active placeholders and static fallbacks retain their space.

The sole root skeleton animation only changes `--sk-phase`. Merge existing root animation lists where needed; never toggle this clock with module loading. Engines without registered-property interpolation can use `data-sk-motion="off"` on the root. Respect reduced-motion preferences.

False branches are absent from preview. Virtual lists, unknown image ratios, and content-measured masonry cannot guarantee exact geometry: use existing estimates or a default block within a rendered container.

Use pnpm for project commands, such as `pnpm check` and `pnpm exec playwright install chromium`. Keep documentation and explanatory copy in English.

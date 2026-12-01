# Integration guide

[Overview](../README.md) · [Integration guide](integration.md) · [API reference](reference.md) · [Development and validation](development.md)

Integrate skeletons into existing React or Vue source. Start with the request owner, preserve the application layout, and author placeholder rules before runtime.

Import `skelcast/skeleton.css` once at the application entry. Core helpers come from `skelcast`; framework adapters come from `skelcast/react` or `skelcast/vue`. See [package entry points](reference.md#package-entry-points).

## Direct element attributes

Trace values to their request owner before adding markers. Fixed headings, descriptions, navigation and field labels remain ordinary content, including in preview. An API-returned headline or description is eligible. Template interpolation and a name such as `title` do not establish asynchronous provenance. Mark only the returned value in mixed content such as `Karma: {user.karma}`. Synchronous editor/conversion output stays unmarked; native image loading has its own lifecycle. See the [field-source rules](../.agents/skills/skelcast/references/fields.md).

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

See the [attribute and geometry reference](reference.md#attributes-and-geometry) for supported markers, presets, and CSS variables.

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

In TypeScript, annotate factories with existing business types and validate plans with `SkeletonListPlan<T>`. See the [runnable registry](../examples/shared/skeleton.data.ts) and its [business types](../examples/shared/types.ts). Both framework examples share those files, which are excluded from the library package. Adapt the declaration pattern to the target application's fields rather than copying the demo model.

Use `""` for strings, `0` for numbers, `false` for booleans, and `[]` for ordinary arrays. Declare nested objects needed by access paths. The agent must explicitly author nested list placeholders and legal defaults for literals, enums, and special types during coding. The runtime does not reflect types or infer object shapes. Do not fabricate truthy values to open business branches.

Factories create independent references for each item. Real example fixtures live separately in [`examples/shared/data.ts`](../examples/shared/data.ts).

## List helper

```js
const rows = skList(items, loading, skeletonData.products);
// { key: string, value: Product, placeholder: boolean }[]
```

Import `skList` from `skelcast` and `skeletonData` from the application's registry. In React, render the returned rows:

```jsx
{rows.map((row) => (
  <article key={row.key} className="product-card">
    <h3 data-sk="text" data-sk-loading={row.placeholder}>
      {row.placeholder ? null : row.value.title}
    </h3>
  </article>
))}
```

In Vue, derive `rows` with `computed()` from the current items and loading state, then render:

```vue
<article v-for="row in rows" :key="row.key" class="product-card">
  <h3 data-sk="text" :data-sk-loading="row.placeholder">
    {{ row.placeholder ? '' : row.value.title }}
  </h3>
</article>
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

Application-owned data leaves receive explicit loading/placeholder state. A default ready prop must not hide an omitted binding in an asynchronous caller. See the [boundary examples](../.agents/skills/skelcast/references/integration.md#visible-module-boundaries) and [coverage/validation decisions](../.agents/skills/skelcast/references/validation.md).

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

Both adapters export `useSkeletonImage()` for existing containers. React accepts a resource object and returns `{ imageRef, state, pending, failed }`. Vue accepts a resource object, getter, or ref and returns refs with those names. Bind the wrapper states, image marker, and resource-dependent key yourself when using these hooks; see the [React](../src/react.tsx) and [Vue](../src/vue.ts) implementations.

Prefer composing these APIs into application-owned shared image/avatar components, then check nested lists and other consumers. A cover image adapter does not cover native member avatars elsewhere in the same card. Third-party components need a usable image ref/lifecycle contract or a controlled replacement/fallback; no runtime DOM scanning is performed. Standalone images can omit `moduleLoading` and rely on their native resource lifecycle.

## Agent integration skill

The [project skill](../.agents/skills/skelcast/SKILL.md) can be invoked as `$skelcast` in this repository. To use it elsewhere, copy the skill directory into the target project's `.agents/skills/`. The skill supplies declaration patterns; the agent must still create that application's runtime registry as `skeleton.data.ts` or `skeleton.data.js`, matching its language and module conventions.

The skill guides source inspection and direct edits to templates, styles, types, requests, and components without requiring a running business page. It does not authorize changes to unrelated pages. Keep project documentation, instructions, comments, and explanatory example copy in English, and use pnpm for project commands.

For multi-module/application-wide tasks, its [coverage and validation reference](../.agents/skills/skelcast/references/validation.md) records request owners, existing branches, list/image ownership and checked outcomes. Narrow tasks remain narrow; static content and excluded controls are classified explicitly. Initial loading, image lifecycle and ready overlays are separate acceptance criteria, and a successful example must not certify unintegrated routes.

## Validation and limitations

Check initial loading, native image lifecycle, and ready overlays separately. Use the [development and validation guide](development.md#validation) for repository checks and the [coverage protocol](../.agents/skills/skelcast/references/validation.md) for application integration acceptance.

Source analysis alone cannot guarantee exact geometry that depends on real text length, unknown image ratios, server-provided layout parameters, or virtual-list measurements. Reuse existing estimates where available; otherwise fall back to a default block within a rendered container.

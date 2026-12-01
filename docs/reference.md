# API reference

[Overview](../README.md) · [Integration guide](integration.md) · [API reference](reference.md) · [Development and validation](development.md)

## Package entry points

| Entry point | Exports |
| --- | --- |
| `skelcast` | `skList`; types `SkeletonListPlan`, `SkeletonRow`, `ImageSource`, and `ImageState` |
| `skelcast/react` | `SkeletonImage`, `useSkeletonImage`, `useSkeletonPreview`; types `SkeletonImageProps` and `SkeletonStyle` |
| `skelcast/vue` | `SkeletonImage`, `useSkeletonImage`, and `useSkeletonPreview` |
| `skelcast/preview` | `createSkeletonPreviewController`, `setSkeletonPreview`, and preview option/controller types |
| `skelcast/skeleton.css` | Shared skeleton styles; import once at the application entry |

```js
import { skList } from "skelcast";
import { SkeletonImage } from "skelcast/react"; // Or skelcast/vue.
import "skelcast/skeleton.css";                // Import once at the application entry.
```

The core entry does not import React or Vue; both are optional peer dependencies. Placeholder registries and business models belong to each application. Its built JavaScript can be used without adopting TypeScript.

## Attributes and geometry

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

For field eligibility, layout constraints, and framework examples, see the [integration guide](integration.md#direct-element-attributes).

## List and image APIs

- [`skList(items, loading, plan)`](integration.md#list-helper): render declared placeholders or real rows.
- [`SkeletonImage` and `useSkeletonImage()`](integration.md#image-adapters): bind native image loading and decoding to a stable layout wrapper.
- [`SkeletonListPlan<T>` and application registries](integration.md#centralized-placeholder-data): declare list counts and factories in the application.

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

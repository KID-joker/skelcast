# Skelcast

Source-authored skeletons for coding agents. Mark elements directly, reuse application layouts, and determine skeleton rules during coding. The runtime only renders those rules.

Supports React 18.3+/19 and Vue 3.5+. Integration requires no skeleton compiler plugin, running business page, login, DOM scan, mounted real content, or runtime geometry inference. Form controls and editors are outside the integration scope.

## Documentation

| Guide | Contents |
| --- | --- |
| [Integration](docs/integration.md) | Field eligibility, React/Vue markers, placeholder registries, lists, module states, and images |
| [API reference](docs/reference.md) | Package entry points, attributes, CSS variables, animation, and development preview |
| [Development and validation](docs/development.md) | Local examples, repository layout, checks, browser tests, and build outputs |
| [Agent skill](.agents/skills/skelcast/SKILL.md) | Source-driven integration workflow and acceptance protocol |

## Basic usage

Import the shared stylesheet once at the application entry. Import core helpers from `skelcast` and framework adapters from `skelcast/react` or `skelcast/vue`.

```js
import { skList } from "skelcast";
import { SkeletonImage } from "skelcast/react"; // Or skelcast/vue.
import "skelcast/skeleton.css";
```

Bind markers to the existing request state and skip real content expressions while loading. Keep fixed headings, labels, and controls as ordinary content.

React:

```jsx
<h3 data-sk="text" data-sk-loading={loading} data-sk-width="medium">
  {loading ? null : product.title}
</h3>
```

Vue:

```vue
<h3 data-sk="text" :data-sk-loading="loading" data-sk-width="medium">
  {{ loading ? '' : product.title }}
</h3>
```

Reuse existing Grid/Flex layouts and pass geometry overrides through `--sk-*` variables. For lists, declare an application-owned placeholder registry and render `skList()` rows with `row.key`. For images, use `SkeletonImage` or `useSkeletonImage()` so decoding and failures have their own lifecycle. Follow the [integration guide](docs/integration.md) for the complete workflow.

## Run locally

Use **pnpm 11.17.0** and **Node.js 22.12 or later**, as declared in [`package.json`](package.json).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the terminal URL (default: `http://localhost:5173`), then choose `/react/` or `/vue/`. Both examples use local images and abortable mock requests. Each module has an independent reload control; the development toolbar also previews translucent skeletons over ready content.

## Checks and builds

```sh
pnpm check          # Type checks, unit tests, and library/example builds.
pnpm build          # Library output in dist/.
pnpm build:examples # Demo output in examples/dist/.
```

See [development and validation](docs/development.md#validation) for browser installation, four-state acceptance tests, and the scope of each check. Generated build directories are created by these commands.

## Use the agent skill

Invoke `$skelcast` in this repository. To use the workflow elsewhere, copy [`.agents/skills/skelcast/`](.agents/skills/skelcast/) into the target project's `.agents/skills/` directory. The skill includes its integration protocol and test helper; application placeholder data stays in the target project.

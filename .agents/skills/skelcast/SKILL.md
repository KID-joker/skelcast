---
name: skelcast
description: Integrate or maintain Skelcast skeletons in Vue or React by analyzing source and editing element attributes, loading bindings, centralized placeholder data, and image lifecycles. Use when adding skeleton loading UI; no business-page execution or content capture is required.
---

# Skelcast Integration

Determine skeleton semantics, sizing rules, and placeholder data from source during coding. Reuse application layouts and edit JSX/templates directly; the runtime only executes already-authored rules.

## Integration constraints

- Infer structure from components, styles, types, and request code. A running business page, login, API capture, or mounted real content is not required.
- Write `data-sk` and `data-sk-loading` directly. Do not introduce attribute generators, skeleton compiler plugins, or runtime DOM analyzers.
- Preserve Grid/Flex, media/container queries, spacing, and business conditions. Skeletons inside existing branches only render after those conditions become true; do not fabricate truthy data to open them.
- Centralize placeholder fields, factories, and list counts in one application-owned registry. Use `skeleton.data.ts` for TypeScript projects and `skeleton.data.js` for JavaScript projects, following existing module and file-extension conventions. Do not introduce TypeScript into a JavaScript project. Use empty strings, zero, and false for primitives. Declare required object paths and legal defaults for special types. Create independent references for each placeholder item.
- Wrap lists with `skList()` and use `row.key`. Empty business IDs and random values must not serve as placeholder keys.
- Skip real-data formatting and complex components such as charts while loading. Placeholder values must not trigger business actions.
- Use text, image, and default-block types. Treat amounts as ordinary text; skip form controls and editors.
- Put markers on actual DOM elements. Check attribute forwarding and existing pseudo-elements; use a neutral leaf container when necessary without breaking layout or HTML semantics.
- Reuse `skeleton.css` for all painting. Pass special geometry through `--sk-*` variables instead of generating per-field CSS. Never override `--sk-phase` or add element/pseudo-element animations.
- Use an image adapter or hook/composable rather than request loading alone. Reserve the declared image ratio, allow the image to load normally, remove its skeleton after decoding, and use a static block for missing or failed images.
- Fall back to a default block for unknown rendered regions. Do not generate extra content for branches that have not rendered.

## Working approach

Locate request boundaries and final DOM elements, then use this evidence order: explicit configuration, rendering and styles, types and usage, field names, default block.

Check the target project's language before creating its registry. Reuse existing business types in TypeScript; use component access paths, request code, API documentation, and optional existing JSDoc in JavaScript. Keep inference in the coding stage. The Skill reference supplies declaration patterns; the agent must still create a real runtime registry in the application. Demo data and the `Product` model belong to `examples/shared/`, not the core library or a `skelcast/data` entry point.

Reuse module loading states and explicitly combine request dependencies. Background refreshes with existing data can retain content rather than replacing it with initial-loading skeletons.

Derive line counts from truncation or explicit constraints; use three lines for paragraphs with no stronger evidence. Empty text cannot reserve height: use the shared in-flow painter. For inline or intrinsically sized text, explicitly set `data-sk-inline="true"` and an appropriate `--sk-inline-width`.

Read [references/integration.md](references/integration.md) for attributes, React/Vue examples, and image APIs. Core implementations live in the repository's `src/`; the public core entry does not depend on either framework.

Keep documentation, instructions, comments, and explanatory example copy in English. Use pnpm for installation, scripts, and executable tools.

Run the target project's type checks, builds, and relevant state-transition tests. Report integrated modules, fallback locations, and how the developer can launch the environment and enable overlays. Preview only paints translucent overlays on ready content; active placeholders retain their space. It must not change loading, inject fake lists, or duplicate business components.

---
name: skelcast
description: Integrate or maintain Skelcast skeletons in Vue or React by analyzing source and editing element attributes, loading bindings, centralized placeholder data, and image lifecycles. Use when adding skeleton loading UI; no business-page execution or content capture is required.
---

# Skelcast Integration

Determine skeleton semantics, sizing rules, and placeholder data from source during coding. Reuse application layouts and edit JSX/templates directly; the runtime only executes already-authored rules.

## Scope and completion

Identify the requested routes/components, their asynchronous modules, and the shared components they render before editing. Keep a narrow request narrow. For an application-wide request, enumerate the source routes and relevant page sections; a few working examples do not establish application-wide coverage. Classify static content, form controls, and editors explicitly rather than requiring markers everywhere.

Track each in-scope module's request owner, render branch, placeholder strategy, list plan, and image primitives. Reuse an existing task report; a multi-module task benefits from a small coverage table. Read [references/validation.md](references/validation.md) for completion decisions and state-transition checks. Neither this inventory nor validation requires running a business page, logging in, or capturing real content.

## Field eligibility

Before adding markers, trace each visible value through its props, store/computed values and request owner. Read [references/fields.md](references/fields.md) for classification examples. An interpolation or a name such as `title` does not prove asynchronous provenance. Fixed headings, descriptions, navigation, field labels, status messages and controls stay unmarked, including ready-preview markers. A headline or description returned by an asynchronous source is eligible; derived values inherit their actual dependencies.

Record the source path and pending owner for eligible fields, and a reason for excluded or unresolved fields in the existing coverage record. When provenance is unresolved, inspect callers or report the gap instead of marking it speculatively. A static/client-only page can correctly need no module skeletons. Preserve native image loading as a separate eligibility/lifecycle decision.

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
- Use an image adapter or hook/composable rather than request loading alone. Inspect shared image/avatar primitives and nested lists as well as direct `<img>` elements. Reserve the declared image ratio, allow the image to load normally, remove its skeleton after decoding, and use a static block for missing or failed images.
- When a visible module's initial loading state cannot render its inner placeholders because of a data-dependent branch, put a neutral default-block fallback in its already-visible outer container. Preserve the original inner branch. Permission, feature and inactive-tab branches must remain absent when false.
- Give each loading region one visual loading owner: keep either its authored skeleton/fallback or its original spinner, not an obscuring combination. Preserve accessible busy/status information.

## Working approach

Locate request boundaries and final DOM elements, then use this evidence order: explicit configuration, rendering and styles, types and usage, field names, default block.

Check the target project's language before creating its registry. Reuse existing business types in TypeScript; use component access paths, request code, API documentation, and optional existing JSDoc in JavaScript. Keep inference in the coding stage. The Skill reference supplies declaration patterns; the agent must still create a real runtime registry in the application. Demo data and the `Product` model belong to `examples/shared/`, not the core library or a `skelcast/data` entry point.

Reuse module loading states and explicitly combine request dependencies. Background refreshes with existing data can retain content rather than replacing it with initial-loading skeletons.

Pass loading/placeholder state explicitly from request-owning containers to application-owned data components. A ready default must not hide an omitted asynchronous caller binding. Shared leaves do not own request fetching, and ready preview markers do not establish initial-loading coverage. Keep `SkeletonImage.moduleLoading` optional for standalone images whose native lifecycle is sufficient.

Derive line counts from truncation or explicit constraints; use three lines for paragraphs with no stronger evidence. Empty text cannot reserve height: use the shared in-flow painter. For inline or intrinsically sized text, explicitly set `data-sk-inline="true"` and an appropriate `--sk-inline-width`.

Read [references/integration.md](references/integration.md) for attributes, React/Vue examples, and image APIs. Core implementations live in the repository's `src/`; the public core entry does not depend on either framework.

Keep documentation, instructions, comments, and explanatory example copy in English. Use pnpm for installation, scripts, and executable tools.

Run the target project's type checks, builds, and relevant state-transition tests. Distinguish tested, source-reviewed and unverified behavior; do not describe an outstanding in-scope module as complete. Report coverage, exclusions, fallback locations, shared image adapters, and how the developer can launch the environment and enable overlays. Validate initial placeholders separately from ready overlays. Preview must not change loading, inject fake lists, or duplicate business components.

For acceptance, exercise the actual request owner with controlled pending, success, empty and failure results in an isolated test or the target's test environment. Include static-content exclusions and retry when supported. The optional [test helper](scripts/assert-skeleton-state.mjs), described in the validation reference, checks authored expectations in Playwright. Equivalent existing tests are sufficient. Source review, marker counts and ready overlays alone cannot earn a four-state pass; record any state that cannot be exercised as unverified. Keep test inspection out of application runtime code.

For URL-controlled preview, use the development-only controller from `skelcast/preview` or the framework's `useSkeletonPreview` adapter. Connect SPA navigation through `subscribe` or explicit `sync()` calls; `pushState` does not emit `popstate`. Dispose the controller with its owner. Keep one controller per root and do not mix imperative preview writes with an active controller. See the integration reference for API examples.

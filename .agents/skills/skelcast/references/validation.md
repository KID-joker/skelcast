# Coverage and validation

## Scope inventory

Use the user's scope as the boundary. A component request does not authorize a full-site rewrite. For a whole-application request, inspect source route declarations, nested page sections and shared components before claiming completion. Redirects and external destinations are not independent local content modules; cross-origin iframe content cannot inherit the application's skeleton CSS.

For each relevant module, record:

| Module / source | Request-state owner | Visibility and data branches | Strategy | List / image ownership | Validation / outcome |
| --- | --- | --- | --- | --- | --- |
| Product results | Existing request hook | Visible region; rows always renderable | Existing layout and list plan | Central registry; shared product image | Initial, ready, empty and error checks |
| Conditional detail region | Parent request | Visible region; detail branch requires data | Outer default block until the original detail branch can render | Shared avatar | Branch and loading transition checks |
| Editor controls | Editor component | User interaction | Outside content-skeleton scope | Not applicable | Source-reviewed exclusion |

This is a review record, not a second runtime configuration or an attribute-generation schema. Reuse the repository's existing task/report format. For a small edit, concise handoff notes can carry the same information without adding a new file.

Use explicit outcomes: integrated and checked; source-reviewed with stated limits; not applicable with a reason; outstanding/unverified. A native spinner or a few ready-content markers do not demonstrate a completed Skelcast integration. Do not derive a pass/fail verdict solely from marker counts, filenames or naming conventions.

## Loading-boundary decisions

The request-owning container chooses the state; the runtime does not infer it from data values.

1. If the module is absent because of permission, a feature flag or an inactive tab, preserve that absence.
2. For a visible module's initial request, use its existing layout and declared placeholders when those elements can render without changing business conditions.
3. If a data-dependent inner branch prevents that, preserve the branch and cover the already-visible outer region with one neutral default block. Reuse declared dimensions/estimates; use the documented block default when no stronger evidence exists. Do not paint on a populated wrapper that would add a block after its existing content.
4. Once the request completes, let the original content, empty or error UI render. An unresolved initial request must not masquerade as a completed empty result.
5. Existing-data refreshes can retain content. Explicitly choose that policy rather than deriving it from arbitrary truthiness or overwriting business data.

Use one visual loading owner per region. Replace an overlapping native spinner when a skeleton covers the same pending state; retain `aria-busy` and appropriate status information. Independent nested requests may have separate owners.

## Shared component contracts

Request containers own asynchronous state, filtering and list plans. Application-owned data leaves receive explicit `loading` or `placeholder` props and only render the authored rules. Prefer required state props for integrated asynchronous consumers, or an explicit typed state contract. Do not use a default ready value as a substitute for wiring those consumers. Truly static consumers can pass ready state explicitly or retain a documented static contract.

Do not move application request models into the library. `data-sk-scope` remains an identifier; it does not implicitly propagate loading.

Inspect rendered image primitives at every relevant level: covers, shared avatars, nested member lists and third-party components. Prefer an application-owned image/avatar wrapper that composes `SkeletonImage` or binds `useSkeletonImage` to an actual image ref. Keep native source loading and decoding active. Missing/failed sources use a static fallback.

If a third-party component exposes no usable ref or lifecycle contract, use a controlled image wrapper with compatible dimensions/semantics or declare a block fallback. Do not discover its inner image through runtime DOM scanning. The library's optional `moduleLoading` remains useful for images that have no module request to wait for.

## Observable acceptance checks

Exercise applicable transitions in an isolated module or the target's existing test environment. Real accounts, live API capture and mounted business data are not prerequisites.

| Scenario | Required observation |
| --- | --- |
| Initial request with renderable layout | Declared number of independent placeholders, stable helper keys, empty primitive business fields, no formatting/navigation/actions on placeholders |
| Data-gated inner branch | Original branch stays false; a visible outer fallback reserves space; no duplicate spinner or empty-result flash |
| Module hidden by permission/feature/tab | Neither business content nor an invented fallback appears |
| Real result | Content replaces initial placeholders and preserves business item identity and actions |
| Completed empty result | Original empty state remains; no fabricated rows or permanent block |
| Request failure | Pending skeleton terminates according to the application's error state; no stranded loading |
| Refresh with cached data | Declared retain/replace policy holds without mutating real data into placeholder defaults |
| Images | Pending, decode-ready, missing/error and source-change behavior; nested/shared image primitives included |
| Overlay preview | Real data, item counts, loading flags and layout stay unchanged; opaque/translucent preview is distinct from loading |
| Preview navigation and teardown | Valid opacity, removed/invalid parameters, SPA navigation, back/forward, ownership cleanup and production-disabled behavior |

Run relevant type checks/builds and the state tests appropriate to the edit. Do not add tests that only match instruction wording or repeat implementation details. A coverage inventory is an authoring/verification aid, not proof that semantic source analysis or visual checks have occurred.

Geometry checks should verify empty-text space, known line constraints, fixed ratios/dimensions, existing Grid/Flex breakpoints and known pseudo-element conflicts. Unknown ratios, virtual rows and image-measured masonry require explicit estimates or a default block, not a claim of pixel equivalence.

## Completion report

Report the requested scope, implemented modules, justified exclusions, remaining gaps and evidence. Separate initial-loading coverage, native image lifecycle coverage and ready-overlay coverage. Tests for a few modules must not certify other routes. Preserve known upstream check failures as separately identified evidence rather than calling the overall check successful.

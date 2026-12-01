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

Alongside module coverage, trace eligible fields using [fields.md](fields.md): response/async source → model/prop → DOM leaf, with the unresolved owner and branch. Record static copy, labels, controls and synchronous output as exclusions, and keep unresolved provenance visible as a gap. Do not equate an interpolation or a field named `title` with an API field.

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

## Executable acceptance

Exercise the actual request owner with a held request, a returned result, a completed empty result and a rejection. Use an isolated fixture, existing request mocks or the target's HTTP test boundary. Do not obtain these states by assigning component data/loading props or enabling preview. Verify retry when the application supports it, including pending again and replacement by the returned values. `[]`, `null`, `0` and empty strings are not interchangeable with pending or failure; choose fixtures matching the application's real contract.

Tests should assert both eligible leaves and representative exclusions. A fixed heading or description must remain visible and unmarked in every state, even in ready overlays. Check fixed labels and controls as well as navigation. Test a returned headline with a different value so a static-heading-only integration cannot pass. For lists, check pending and returned counts, stable helper keys and absence of placeholder links/actions. Check nested requests independently and retain the application's cached-refresh policy.

The optional [`assertSkeletonState`](../scripts/assert-skeleton-state.mjs) helper provides Playwright assertions without adding runtime code, changing requests or generating markers. It requires the target's existing `@playwright/test` dependency. Copy the skill directory normally; import the helper into tests only. It validates explicitly authored selectors and expected values, not semantic provenance or omitted routes. Equivalent existing tests are sufficient; do not install a second test stack solely for this helper.

For example, after holding the real request through the target's test mock:

```js
import { assertSkeletonState } from './.agents/skills/skelcast/scripts/assert-skeleton-state.mjs';

const checks = {
  scope: '#stories', // One request owner; bind its aria-busy explicitly.
  empty: '#empty', error: '#error', spinner: '.spinner', // Scope-relative selectors.
  staticContent: [ // Page-relative selectors with source-reviewed exclusions.
    { selector: '#heading', text: 'Latest stories' },
    { selector: '#description', text: 'Stories from the feed.' },
  ],
  controls: ['#search', '#reload'],
};
await assertSkeletonState(page, {
  ...checks, state: 'loading', placeholderCount: 6,
  fields: [{ selector: '.title', count: 3 }, { selector: '.points', count: 3 }],
  rows: { selector: 'article', count: 3 },
});

// Release the held request with a known response, using the target's test mock.
await request.fulfill({ json: returnedStories });
await assertSkeletonState(page, {
  ...checks, state: 'success',
  fields: [
    { selector: '.title', values: returnedStories.map(item => item.title) },
    { selector: '.points', values: returnedStories.map(item => String(item.points)) },
  ],
  rows: { selector: 'article', count: returnedStories.length },
});

// In separate request runs, return [] and reject, respectively.
// Call these after each corresponding result has settled, not consecutively on one result.
await assertSkeletonState(page, { ...checks, state: 'empty', rows: { selector: 'article', count: 0 } });
await assertSkeletonState(page, { ...checks, state: 'error' });
```

`fields` and `rows` are relative to the module scope. Loading checks require positive counts, blank pending text, visible element/painter dimensions, and no placeholder links/controls. Terminal states require zero module-owned pending leaves; success also compares actual response-field values. Empty and error indicators must be distinct and mutually exclusive. Static/control checks reject markers on the selected element, its ancestors and its descendants. Use leaf selectors for mixed label/value content rather than declaring the populated wrapper static.

If native images or nested requests can still load independently after this owner settles, list only those scope-relative owners in `independentRegions` and test their lifecycles separately. Exclusions do not justify skipping the parent fields. A scope with a native spinner must declare its selector so the helper can reject simultaneous visual loading owners. The helper does not prove action-handler safety, registry reference independence, exact layout equivalence, or preview navigation; retain the corresponding source review and specialized tests.

In this repository, `pnpm test:acceptance` runs isolated React/Vue HTTP fixtures and rejection tests for broken integrations. `pnpm test:browser` includes those checks with the CSS/image/preview tests. Neither command needs a business server or external service. A helper pass is evidence only for the supplied fields, exclusions, states and scope.

## Completion report

Report the requested scope, implemented modules, justified exclusions, remaining gaps and evidence. Separate initial-loading coverage, native image lifecycle coverage and ready-overlay coverage. Tests for a few modules must not certify other routes. Preserve known upstream check failures as separately identified evidence rather than calling the overall check successful.

A four-state acceptance claim requires observed loading, success, empty and failure results for each in-scope owner, plus static/control exclusions. Include the command/results or equivalent test evidence. When an applicable state cannot be exercised, mark it unverified and explain why; source review or a ready screenshot cannot substitute for it.

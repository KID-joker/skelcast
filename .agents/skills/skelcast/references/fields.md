# Trace field sources before marking

Skeleton eligibility follows a value's source and unresolved dependency, not its tag, variable name or template syntax. Read request code and follow response transformations, store/computed values and component props to the final DOM leaf. Types describe shape; they do not prove that a value is asynchronous.

| Source | Example | Decision |
| --- | --- | --- |
| Fixed copy or local configuration | `News`, `User:`, an imported page description, an i18n heading | Leave unmarked, including in preview. Ordinary content already provides its own space. |
| Request-backed value | `response.items[i].title` → store → card prop → heading | Mark the value leaf and bind its explicit unresolved request state. |
| Derived request-backed value | Age from `item.time`, hostname from `item.url`, formatted amount | Eligible when its dependency is unresolved. Defer formatting while pending and preserve the original optional branch. |
| Mixed static and returned content | `Karma: {user.karma}` | Mark only the returned value. Keep the label visible. |
| Synchronous client input/output | Search input, Base64 editor, computed conversion result | Leave controls and ready local output unmarked. A template expression alone is insufficient. |
| Asynchronous local work | Existing worker result or lazy module content | Trace its actual pending owner; network access is not a prerequisite. Exclude controls. |
| Image resource | Static URL or API avatar | Inspect the native resource lifecycle separately. A static URL can still need decode/loading handling. |
| Unknown provenance | Shared `title` prop with uninspected callers | Trace callers before editing; otherwise record the unresolved field without claiming coverage. |

Use the existing coverage report to connect eligible leaves to `source → model/prop → DOM`, the request owner, pending condition, render branch and placeholder rule. Group repeated leaves with the same contract. Record representative exclusions with their source and reason; do not build a second runtime field registry or add provenance attributes to production DOM.

For example, `h1>{{ pageTitle }}</h1>` may be static configuration and remain unmarked, while `h2>{{ story.title }}</h2>` may be an API field. Conversely, an API's `description` remains eligible despite its name. For a component used by both static and asynchronous callers, inspect every in-scope caller and pass state explicitly; a default ready prop must not hide missing wiring.

Check optional branches separately from field eligibility. A missing URL must not be replaced with a truthy fake URL to display a hostname placeholder. Retain the branch, use an already-visible outer fallback where necessary, and state which leaves have initial coverage versus ready-only conditional coverage.

The acceptance tests must include both eligible leaves and representative exclusions. DOM assertions validate the authored decisions; they cannot discover API provenance or certify fields omitted from the coverage record.

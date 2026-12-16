# apps/web

You own the public face of the product: the marketing site, the pricing page, the templates catalogue, the blog, the changelog and the knowledge base. Every page here is read by someone deciding whether to trust the product, so the writing and the rendering matter as much as the code.

The [root guide](../../AGENTS.md) holds the rules that cut across every workspace: the API path, the auth base path, the wire contracts, the research protocol and the git workflow. Read it when your change touches one of them, not before every edit.

## Service boundary

`apps/web` owns its browser clients in `src/lib/auth-client.ts` and `src/lib/orpc.ts`. The `apps/app` wrapper is app-specific and is not imported here. Application code must not import the Core auth runtime or `@workspace/database`; the browser clients call the server endpoints and the API calls Core for persisted product operations. Keep client-visible shapes in `@workspace/contracts`. Product showcase snippets should follow this boundary or clearly label a different server-side template architecture.

## Key files

| Path | Owns |
|---|---|
| `src/app/(marketing)/` | Home, pricing, stack, ecosystem, customers, CLI pages. |
| `src/app/(product)/` | Templates catalogue, Sections and components showcase, use cases. |
| `src/app/(content)/` | Blog, changelog and knowledge base, fed by content collections. |
| `src/app/(legal)/` | Privacy, terms and cookies. |
| `src/app/r/registry.json/route.ts` | The catalogue index, in the shadcn registry shape. |
| `src/app/r/[name].json/route.ts` | One registry item. |
| `src/registry/catalogue.ts` | The catalogue data behind both routes. |
| `content/` | The MDX sources: `posts/`, `knowledge-base/`, `releases/`, `authors/`. |
| `src/components/catalog/` | The shared catalogue components. |
| `src/app/**/` route-local modules | Orchestration beside the route that uses it: the modules call the browser clients and pass the results down as typed props to `src/components/`. |

## Conventions

- **Content lives in `content/`, not in the components.** The blog, the changelog, the knowledge base and the authors are MDX files, compiled by content collections. Run `pnpm content-collections` after adding or renaming a content file, otherwise the types do not regenerate.
- **`*-snippets.ts` files hold code samples as strings.** The files under `src/components/` whose name ends in `-snippets.ts` display code on the page. Their imports are text, not dependencies. Do not read them as a dependency graph, and do not try to make them resolve.
- **Components come from `@workspace/ui`.** This app resolves that package through a `paths` alias in `tsconfig.json`, so the source is compiled directly. The same alias covers `@workspace/cookies`, which this app uses without declaring it in `package.json`.
- **The templates catalogue reads from the API.** The registry rows are served by `packages/api` and enriched with live GitHub data. The catalogue here is the component catalogue, which is a different thing: it is the list of UI blocks and components that can be copied into a project.
- **Copy follows the content rules in `DESIGN.md`.** Title case for labels and buttons, sentence case for body text, actions written as verb plus noun, and no exclamation marks.

## Render layer boundary

`src/components/` renders only. A component must not reach, directly or through a helper, the product API, auth, the database, `@orpc/*`, the Better Auth runtime clients, `@tanstack/react-query`, `fetch()`, `XMLHttpRequest`, `sendBeacon`, a network client library (`axios`, `ky`, `swr`, `ws`), the web service client modules, or `next/headers`. A component must not import a `"use server"` module or declare an inline server action: marketing forms and mutations that call a server action stay in the route module that renders them. Pages, layouts and the route-local modules beside them call the clients and pass the results down. `scripts/check-render-layer-boundary.mjs` checks the families listed above in CI, following the runtime import graph; it is not a complete proof of the rule (its exact coverage is defined by the script and its fixtures), and reviewers must still judge indirection it cannot resolve. A type-only import is allowed and is reported. A component in `src/components/` must not be named `Page` or end with `Page`: a page screen belongs to its Next.js route. The `project/no-page-named-component` oxlint rule enforces this through `pnpm lint`.

## Hooks and effects

- Project-defined hooks belong under `apps/web/src/hooks/`, grouped into feature subdirectories when useful. Keep data orchestration and browser subscriptions out of page and component modules.
- Components and pages must not call React `useEffect` or `useLayoutEffect` directly. Put necessary external synchronization in a purpose-specific hook under `src/hooks/`, with explicit inputs and symmetric cleanup. Prefer render-time derivation, event handlers, and query/store APIs when they express the behavior directly.
- Package-owned hooks stay in their owning package. Do not move third-party hooks into this app.
- The Oxlint effect boundary resolves React named, default, and namespace imports, local identifier aliases, and literal computed members such as `React["useEffect"]`. Dynamically computed members and re-exported bindings need project-wide symbol analysis, which this local syntax rule does not perform. Do not use those indirections to hide effects.

## Commands

```bash
pnpm dev                    # next dev, port 3000
pnpm build
pnpm test                   # vitest, unit tests in tests/unit
pnpm test:e2e               # playwright, tests in tests/e2e
pnpm test:e2e:local         # playwright against a local server
pnpm content-collections    # regenerate the content types
pnpm typecheck
pnpm lint
pnpm format
```

## Tests

`tests/unit/` holds the Vitest suites, `tests/e2e/` holds the Playwright specs: navigation, the session-aware header, the templates index, the templates detail page and the templates cache.

## Gotchas

- The templates pages depend on the API. When the API is not running, they render their empty state rather than failing.
- `next.config.ts` allows SVG and local IP addresses in `next/image`. Both are deliberate and both have a comment explaining why. Do not tighten them without reading the comment.

## Related guides

- [Root guide](../../AGENTS.md)
- [packages/api](../../packages/api/AGENTS.md)
- [packages/ui](../../packages/ui/AGENTS.md)
- [packages/cookies](../../packages/cookies/AGENTS.md)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Storybook app conventions

- This app documents shared primitives exported from `packages/ui` and selected page sections from `apps/web`.
- Keep primitive examples in `stories/components/<component>.stories.tsx` and page-section examples under `stories/web/<area>/<page>/<section>.stories.tsx`. Add page-section stories for active, self-contained sections that can render without server data or app-level runtime behavior.
- Keep Storybook-specific presentation here rather than adding catalogue files to the UI package or changing the production page components just to support stories.
- The `@` Vite and TypeScript aliases point to `apps/web/src` for page-section stories. Prefer sections that do not require additional aliases, framework shims, or application providers.
- `api/mcp.ts` is the public remote MCP endpoint. Keep it unauthenticated and restrict it to Storybook's documentation tools and generated manifests.
- Keep the `Mode` toolbar synchronized with the `.dark` class used by `packages/ui` design tokens.
- Vercel preview selection requires the `VERCEL_STORYBOOK_PROJECT_ID` Actions variable after the Vercel project has been created and linked to `apps/storybook`.

## Storybook never reaches the product API or auth

Storybook is a documentation surface. Its previews and stories must never send real API or auth traffic, directly or through a shared component.

The split follows responsibility:

- Pages, route handlers and orchestration-only containers may fetch, use query hooks and connect callbacks to the real API. For the newsletter, `apps/web/src/app/actions.ts` owns the `subscribeToProductNewsletter` server action and calls the web app's existing oRPC client.
- Reusable rendering components (footer, header, template grid and similar) must not know or call an external service. They must not import a client, a query hook or anything that transitively pulls one in.
- Domain data, state and callbacks reach rendering components from app orchestration through props or slots. Storybook supplies fixtures and local fake callbacks that resolve without a request.
- Local UI state, formatting and interaction inside a rendering component are fine.

### What the guard enforces

`scripts/storybook-api-guard.mjs` walks the import graph with the TypeScript compiler API. Its roots are every file in `.storybook/` and `stories/` (`.ts`, `.tsx`, `.mdx`). It follows relative imports, the Vite aliases declared in `.storybook/main.ts`, `@workspace/*` packages through their `exports` map, and `export ... from` re-exports. It fails when any module in that graph imports a forbidden package or resolves to a forbidden path.

Forbidden packages, matched by name and every subpath: `@workspace/api`, `@workspace/deesse` (the first-party runtime that builds the product API and Better Auth), `@workspace/database`, `@workspace/core`, `@workspace/cache`, `@workspace/email`, `@workspace/storage` (first-party object storage with server-only credentials), `@workspace/mcp` (the product MCP server), `@workspace/env/server`, `better-auth`, `@better-auth/*`, `@orpc/*`, `hono`, `@hono/*`, `drizzle-orm`, `postgres`, `pg`, `resend`, `@upstash/*`, `@aws-sdk/*` (the storage provider SDK).

Forbidden paths: `packages/{api,deesse,database,core,cache,email,storage,mcp}`, `packages/env/src/server`, `apps/app`, `apps/agent`, `apps/web/src/lib/orpc.ts`, `apps/web/src/lib/auth-client.ts` and `apps/web/src/app/actions.ts`.

The guard test `every forbidden path and workspace package still exists in the repository` fails when an entry names a path or `@workspace/*` package that no longer exists, so a renamed package cannot leave a silent gap. Add an entry only with the package or path it names.

The guard test `the guard fails first-party storage and its provider SDK` runs a fixture that imports `@workspace/storage` and `@aws-sdk/client-s3`, and fails if either import is not reported.

The remote MCP endpoint `api/mcp.ts` is outside the guard roots, so the guard does not read it. Its invariant is checked by reading it: it imports only `@storybook/mcp`, and its only outbound request goes to its own `/manifests/*.json`, resolved against the incoming request origin. It must not gain a product API, auth, storage or `@workspace/mcp` import. This Storybook endpoint is distinct from the product MCP server `@workspace/mcp`, which the guard forbids. Bringing `api/` into the guard roots would be a separate change.

Type-only imports (`import type`, `export type ... from`) are erased at compile time. They are reported and not treated as violations.

Coverage limits: third-party packages in `node_modules` are leaves and are not walked. CSS, images and JSON are leaves. `require()`, `import.meta.glob()` and `import()` with a non-literal specifier fail the guard because it cannot follow them. MDX is not parsed by TypeScript, so its import statements are matched line by line, with fenced code blocks ignored. A path the guard cannot resolve fails the guard. The guard does not check the rest of the repository: it is not a whole-repo semantic lint.

`scripts/storybook-runtime-guard.mjs` loads every story and docs page of the built `storybook-static` output in Chromium and aborts every request that is not a local static asset. It reports real API or auth paths (`/api/`, `/rpc`) and any external origin. CI runs both checks with `pnpm --filter @workspace/storybook test:guard` after the Storybook build. `tests/guard-fixtures/` holds fixtures that must fail the guard: an indirect import two modules deep, a direct import of `@workspace/deesse`, a re-export, a non-literal dynamic import and a page that sends real requests.

### What each check covers

Three different things can send traffic from Storybook, and each check covers only some of them:

| Layer             | What it means                                                                                                                       | Checked by                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Imports inspected | A module reachable from `.storybook/` or `stories/` imports a forbidden package or path. The code is present even if it never runs. | `storybook-api-guard.mjs`, statically, for every module in the graph                                |
| Traffic on open   | A story or docs page sends a request when it loads.                                                                                 | `storybook-runtime-guard.mjs`, in Chromium, once for each story and docs page of `storybook-static` |
| Interactions      | A click, a form submit or another user action sends a request.                                                                      | Not checked by either script. Stories must resolve their actions locally.                           |

A passing guard therefore proves that no forbidden module is reachable and that no page sends a real request when opened. It does not prove that interactions are free of traffic.

The newsletter footer story follows the rule for interactions. It renders `NewsletterSignup` with `demo` and a local `demoSubscribe` callback, so submitting the form shows "Demo only" text and never calls the fake callback. The callback only satisfies the required prop. The live `subscribeToProductNewsletter` action in `apps/web/src/app/actions.ts` and its `apps/web/src/lib/orpc.ts` client stay out of the story graph, as the forbidden paths require.

### Adding a fake for a new component

1. Keep the rendering component free of clients and data fetching. Pass the data and the actions it needs as props or slots.
2. If the product wrapper owns the real call, leave it in the wrapper and keep the wrapper out of the story graph.
3. In the story, supply fixture data and a local fake callback that resolves without a request. Keep the fake next to the story, as the footer story does with `demoSubscribe`.
4. Run `pnpm --filter @workspace/storybook test:guard`. If the guard reports a path, move the call out of the rendering component rather than adding the path to an allowlist.
5. Do not add a Storybook exemption to the forbidden lists without a design decision recorded in this file.

The Google Fonts import was removed from `.storybook/fonts.css` because the runtime guard treats every external origin as a violation. Storybook falls back to the system sans-serif and monospace fonts. Self-hosting Geist is the way to restore the typeface.

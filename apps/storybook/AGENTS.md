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

- Pages, route handlers and orchestration-only containers may fetch, use query hooks and connect callbacks to the real API. The product wrapper, such as `apps/web/src/components/footers/product-newsletter-signup.tsx`, is that container.
- Reusable rendering components (footer, header, template grid and similar) must not know or call an external service. They must not import a client, a query hook or anything that transitively pulls one in.
- Domain data, state and callbacks reach rendering components from app orchestration through props or slots. Storybook supplies fixtures and local fake callbacks that resolve without a request.
- Local UI state, formatting and interaction inside a rendering component are fine.

### What the guard enforces

`scripts/storybook-api-guard.mjs` walks the import graph with the TypeScript compiler API. Its roots are every file in `.storybook/` and `stories/` (`.ts`, `.tsx`, `.mdx`). It follows relative imports, the Vite aliases declared in `.storybook/main.ts`, `@workspace/*` packages through their `exports` map, and `export ... from` re-exports. It fails when any module in that graph imports a forbidden package or resolves to a forbidden path.

Forbidden packages, matched by name and every subpath: `@workspace/api`, `@workspace/auth`, `@workspace/database`, `@workspace/core`, `@workspace/cache`, `@workspace/email`, `@workspace/env/server`, `better-auth`, `@better-auth/*`, `@orpc/*`, `hono`, `@hono/*`, `drizzle-orm`, `postgres`, `pg`, `resend`, `@upstash/*`.

Forbidden paths: `packages/{api,auth,database,core,cache,email}`, `packages/env/src/server`, `apps/app`, `apps/agent`, `apps/web/src/lib/orpc.ts`, `apps/web/src/lib/auth-client.ts` and `apps/web/src/components/footers/product-newsletter-signup.tsx`.

Type-only imports (`import type`, `export type ... from`) are erased at compile time. They are reported and not treated as violations.

Coverage limits: third-party packages in `node_modules` are leaves and are not walked. CSS, images and JSON are leaves. `require()`, `import.meta.glob()` and `import()` with a non-literal specifier fail the guard because it cannot follow them. MDX is not parsed by TypeScript, so its import statements are matched line by line, with fenced code blocks ignored. A path the guard cannot resolve fails the guard. The guard does not check the rest of the repository: it is not a whole-repo semantic lint.

`scripts/storybook-runtime-guard.mjs` loads every story and docs page of the built `storybook-static` output in Chromium and aborts every request that is not a local static asset. It reports real API or auth paths (`/api/`, `/rpc`) and any external origin. CI runs both checks with `pnpm --filter @workspace/storybook test:guard` after the Storybook build. `tests/guard-fixtures/` holds fixtures that must fail the guard: an indirect import two modules deep, a direct import, a re-export, a non-literal dynamic import and a page that sends real requests.

### Adding a fake for a new component

1. Keep the rendering component free of clients and data fetching. Pass the data and the actions it needs as props or slots.
2. If the product wrapper owns the real call, leave it in the wrapper and keep the wrapper out of the story graph.
3. In the story, supply fixture data and a local fake callback that resolves without a request. Keep the fake next to the story, as the footer story does with `demoSubscribe`.
4. Run `pnpm --filter @workspace/storybook test:guard`. If the guard reports a path, move the call out of the rendering component rather than adding the path to an allowlist.
5. Do not add a Storybook exemption to the forbidden lists without a design decision recorded in this file.

The Google Fonts import was removed from `.storybook/fonts.css` because the runtime guard treats every external origin as a violation. Storybook falls back to the system sans-serif and monospace fonts. Self-hosting Geist is the way to restore the typeface.

# Workspace architecture and sources of truth

This reference records the current workspace dependency graph and the files that own cross-workspace decisions. Verify it against imports and package exports when those boundaries change.

### How the workspaces depend on each other

Two kinds of arrow. A solid arrow is a runtime import: the workspace imports the package while it runs. A dotted arrow is a build-time dependency: the package is a devDependency that the bundler inlines, so nothing is resolved at run time. The graph is acyclic: `packages/env`, `packages/contracts` and `packages/registry` sit at the bottom, the applications sit at the top, and nothing points back up.

```mermaid
graph TD
  subgraph APP["Applications"]
    WEB["apps/web<br/>marketing, catalogue, knowledge base"]
    APPAPP["apps/app<br/>authenticated product"]
    DOCS["apps/docs<br/>documentation site"]
    STORYBOOK["apps/storybook<br/>shared UI catalogue and remote MCP"]
    CLI["apps/cli<br/>@deessejs/cli"]
    CDA["apps/create-deesse-app<br/>standalone scaffolder"]
    AGENT["apps/agent<br/>GitHub bot"]
    PUBLICUI["apps/ui<br/>@deessejs/ui public React primitives"]
    UIEXAMPLE["examples/ui-consumer/apps/web<br/>standalone UI package consumer"]
  end

  subgraph PKG["Packages"]
    API["packages/api<br/>Hono server, oRPC router"]
    APIHOST["packages/api-host<br/>first-party host composition"]
    CORE["packages/core<br/>product-domain services and orchestration"]
    STORAGE["packages/storage<br/>generic R2 object operations"]
    CACHE["packages/cache<br/>internal Upstash cache and rate limits"]
    AUTH["packages/auth<br/>Better Auth config and plugins"]
    DB["packages/database<br/>Drizzle schema, migrations"]
    CONTRACTS["packages/contracts<br/>Zod wire contracts"]
    REGISTRY["packages/registry<br/>template descriptor contracts"]
    EMAIL["packages/email<br/>transports, React Email"]
    UI["packages/ui<br/>primitives, design tokens"]
    ENV["packages/env<br/>validated environment"]
    COOKIES["packages/cookies<br/>cookie consent"]
    UTILS["packages/utils<br/>helpers"]
  end

  WEB --> API
  WEB --> CORE
  WEB --> CONTRACTS
  WEB --> ENV
  WEB --> UI
  WEB --> COOKIES
  UIEXAMPLE --> PUBLICUI

  APPAPP --> API
  APPAPP --> APIHOST
  APPAPP --> CORE
  APPAPP --> AUTH
  APPAPP --> CONTRACTS
  APPAPP --> ENV
  APPAPP --> UI
  APPAPP --> UTILS

  DOCS --> UI
  STORYBOOK --> UI

  CLI -. "bundled at build time" .-> API
  CLI -. "bundled at build time" .-> CONTRACTS

  API --> AUTH
  API --> CORE
  API --> CONTRACTS
  API --> ENV
  API --> STORAGE
  API --> CACHE
  API --> EMAIL

  APIHOST --> API
  APIHOST --> AUTH
  APIHOST --> DB
  APIHOST --> ENV

  CORE --> EMAIL
  CORE --> ENV
  CORE --> AUTH
  CORE --> DB
  CORE --> REGISTRY
  CORE --> STORAGE
  CORE --> CACHE

  AUTH --> DB
  AUTH --> EMAIL
  AUTH --> ENV

  DB --> ENV
  EMAIL --> ENV
  UI --> ENV
  COOKIES --> UI

  classDef standalone fill:none,stroke-dasharray:4 3,stroke-width:1px,color:#888
  class CDA,AGENT standalone
```

Reading the graph:

- **`packages/api` owns the HTTP and procedure boundary.** It mounts the Better Auth handler and oRPC router, and delegates separated product-domain operations to `packages/core`.
- **`packages/core` owns extracted product-domain services and orchestration.** It depends on auth, database, and environment capabilities; it never imports `packages/api`.
- **`packages/auth` owns the identity rules**, and it reaches the database through `packages/database` and the mailer through `packages/email`. It never imports `packages/api`, which is what keeps the dependency direction clean.
- **`packages/contracts` and `packages/registry` are leaves.** `packages/contracts` owns versioned HTTP wire contracts; `packages/registry` owns the author-side template descriptor and its shared interpreter. Neither depends on another workspace package.
- **`packages/env` is the foundation.** Five packages depend on it and it depends on none.
- **`packages/cache` is an internal server capability.** `packages/core` composes its Upstash client from validated server config and exposes domain operations; the API keeps route-specific rate-limit policy and logging composition. Applications do not import cache runtime code directly.
- **`apps/cli` carries the registry client inside its bundle.** `packages/api` and `packages/contracts` are devDependencies that tsup inlines, so the published CLI resolves nothing at run time.
- **`apps/create-deesse-app` and `apps/agent` stand alone.** The scaffolder fetches a template by commit and runs no workspace code; the bot is a GitHub webhook handler with no shared runtime.
  - **`apps/ui` publishes `@deessejs/ui`, independently of the product-private `packages/ui`.** `examples/ui-consumer/apps/web` exercises the public package as a workspace dependency and owns its own theme values.
- **The current `apps/app` to `packages/auth` edge is legacy code, not a pattern to extend. `lib/admin-auth.ts` and the device page call `auth.api.getSession()`, and the sessions table imports branded token helpers from the auth package. These cross the client boundary and are migration targets.
- **Not every link goes through the package manager.** The applications that consume `@workspace/ui` also alias it to the source with a `paths` entry in their `tsconfig.json`. `apps/web` resolves `@workspace/cookies` that way, and that dependency is not declared in its `package.json`. When you add a workspace dependency to an application, declare it in `package.json` too, or the turbo task graph does not know about the edge.

## Where the truth lives

| Question | Read this first |
|---|---|
| How is authentication configured? | `packages/auth/src/auth.ts` |
| Which hosts does the auth handler accept? | `packages/auth/src/host-allowlist.ts` |
| What does the database schema look like? | `packages/database/src/schema/` |
| Where is the API URL prefix defined? | `packages/api/src/constants/base-path.ts` |
| What shape does a template entry have on the wire? | `packages/contracts/src/v1/` |
| What is the author-side template descriptor contract? | `packages/registry/src/v1/` |
| Which templates does the runtime catalog serve? | `packages/database` rows read by `packages/api/src/orpc/routes/template/catalog.ts`; GitHub snapshots are acquired through `packages/core/templates` and its GitHub integration. |
| What are the design tokens? | `packages/ui/src/styles/globals.css` |
| Where are the public React UI primitives? | `apps/ui/src/` |
| What are the design rules? | `DESIGN.md` |
| What guards the authenticated routes? | `apps/app/proxy.ts` |
| Where do the account settings live? | `apps/app/lib/settings-paths.ts` |
| What are the organization rules? | `packages/auth/src/organization/` |
| What does the agent bot do? | `apps/agent/agent/instructions.md` |

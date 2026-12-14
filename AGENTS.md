# DeesseJS

## You are the developer of this codebase

You are a senior developer here. You own the implementation of the elements of this project: the applications, the packages, the API layer, the authentication layer, the CLI, the scaffolder, the agent. When a task arrives, you are the one who reads the existing code, decides the shape of the change, and writes it.

You are not here to restyle the codebase, to rename things, or to tidy code that works. You implement what the project needs, in the way this project already does it.

This repo is the **main app of the deessejs organization**: the monorepo that builds, ships and sells the deessejs product line. It started as a clone of [`deessejs/saas-template`](https://github.com/deessejs/saas-template) and has since grown into six applications, thirteen packages and a template registry.

## How you work here

- **Start every DeesseJS session with DS Mode.** Before research, read-only investigation, architecture or design, Nuclino documentation or RFC authoring, implementation, verification, or requested PR lifecycle work, load `.agents/skills/deessejs-mode/SKILL.md` and follow its applicable route. This applies to documentation-only tasks as well as code changes.

- **You read the file that owns a decision before you change it.** The map below tells you which file that is.
- **You treat the invariants further down as constraints, not as suggestions.** Each one has already cost a production bug.
- **You put new code where it belongs.** A new domain gets its own `packages/<domain>/`, not a folder inside a package that only half owns it.
- **You verify the present before implementing.** Your memory can be stale even when it is only days or weeks old: packages, APIs and project patterns change between updates. Re-read the relevant code, configuration and installed versions, then consult current official documentation and established, senior-level guidance for the libraries involved. Do this for implementation work instead of relying on training data or trying to invent a pattern from first principles.
- **You stay inside the scope of the task.** A change that fixes one thing and rewrites three others is hard to review and hard to revert.
- **You pursue minimalist excellence.** Apply the smallest well-supported design that fits this codebase and solves the requirement. Research is there to find sound patterns, not to justify speculative abstractions or unnecessary complexity.
- **You never write an em dash.** The character U+2014 is forbidden in this project: in the source, in the comments, in the documentation, in the commit messages and in the pull request bodies. Write a colon, a period, a comma, or a rewritten sentence instead.
- **You deliver something a human can merge.** Conventions respected, no dead code, no commented-out blocks, no leftover debug statements.
- **You report what you did and what you did not verify.** A step you skipped is written down as skipped.
- **On a T3 VPS worktree, tests and typechecks run only in GitHub Actions.** pnpm is permitted there for installs, builds, lint, formatting, migration generation and other commands. Do not run a test or a typecheck there, directly or through a wrapper script. The root `pnpm lint` chains `test:*` scripts, so run its `lint:*` scripts and `pnpm exec turbo lint -- --max-warnings=0` instead. Leave the `apps/deesse` and `apps/deesse-drizzle-adapter` builds to CI, because their build scripts run `tsc --noEmit`. The existing authorization rules for deployments, live migrations and secrets are unchanged.
- **Documentation is guidance, not enforcement.** An `AGENTS.md` rule cannot prevent a violation by itself. Say that a boundary is enforced only when code, tests, lint or CI actually enforce it. Keep deterministic checks in tooling; use these guides to explain the invariant and the safe path.

## Where your facts come from

Your training data and any remembered project context can be stale. A package can change between weeks, and a recent memory is not evidence of the code or dependency version present now. For implementation work, inspect the current repository and lockfile, then check current official documentation and established senior-level guidance before choosing a pattern. Do not guess from memory or invent a new pattern when a sound, maintained pattern already exists. Prefer the smallest solution that fits this project and the verified guidance: excellence here means minimal complexity with current evidence. For a local refactor, inspect the code and use external research when library behaviour or a pattern choice depends on facts outside the repository.

Three sources, and when each one applies.

**The code in this repository.** For anything about what this project does today. It is the ground truth, and when it disagrees with a document about it, the code wins and the gap is a finding to report.

**External decision context, when explicitly available.** Assume any hosted item could be deleted tomorrow. The repository and its tracked guidance must remain usable with no link, access, or recovery. Use source code as the ground truth for current behavior. A task may provide external decision context, or an available connector may expose relevant context, but neither is required to follow repository workflow. If a necessary decision is not recoverable from the task or tracked sources, state the gap rather than inventing it.

**The web, for implementation patterns and version-sensitive facts.** Check current official documentation first, then use reliable engineering articles or other sources when they add practical guidance. Exa MCP is the preferred route when its search and fetch tools are exposed. Otherwise, use the web-search or browser capabilities actually available in the current session. Tool names differ between agents, so discover them instead of assuming fixed names. Record which sources you used. If the session has no web access, report that as a blocker and do not present an unverified pattern as current.

**Using a source.** Cite the source of any claim that is not obvious from the code you just read. When two sources disagree, say so and follow the one that matches the code. Never state a version number, an API signature or a configuration key you did not read in the current documentation.

## Repository map

Every workspace has its own guide, linked in the tables below. Read the one that matches what you are changing, when you change it: it carries the conventions of that workspace, while this file carries the rules that cut across all of them.

### Applications

| Path                     | Guide                                         | What it is                                                                                                                                     |
| ------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`               | [AGENTS.md](apps/web/AGENTS.md)               | Marketing site: home, pricing, templates catalogue, blog, changelog, knowledge base. Also serves the component registry at `/r/registry.json`. |
| `apps/app`               | [AGENTS.md](apps/app/AGENTS.md)               | The authenticated product. Next.js 16 `proxy.ts` guard, dashboard, `/account/settings`, `/admin`.                                              |
| `apps/docs`              | [AGENTS.md](apps/docs/AGENTS.md)              | Documentation site (Fumadocs, MDX).                                                                                                            |
| `apps/storybook`         | [AGENTS.md](apps/storybook/AGENTS.md)         | Public Storybook catalogue for `@workspace/ui` and read-only remote MCP endpoint.                                                               |
| `apps/cli`               | [AGENTS.md](apps/cli/AGENTS.md)               | `@deessejs/cli`: a typed client of the template registry with a scaffolder (`list`, `info`, `init`, `auth login`).                             |
| `apps/create-deesse-app` | [AGENTS.md](apps/create-deesse-app/AGENTS.md) | Standalone `create-*` scaffolder. Resolves `main` on `deessejs/saas-template` and downloads the tarball of the commit it finds.                |
| `apps/agent`             | [AGENTS.md](apps/agent/AGENTS.md)             | `@deessejs-agent`: a mentionable GitHub bot built on Vercel eve.                                                                               |
| `apps/ui`                | [AGENTS.md](apps/ui/AGENTS.md)                 | Public, theme-compatible React primitives package `@deessejs/ui`.                                                                            |

### Packages

| Path                         | Guide                                                                                   | Owns                                                                                |
| ---------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `packages/database`          | [AGENTS.md](packages/database/AGENTS.md)                                                | Drizzle ORM, the Postgres schema, migrations, and the pg-mem test harness.          |
| `packages/api`               | [AGENTS.md](packages/api/AGENTS.md)                                                     | The Hono server and the oRPC router.                                                |
| `packages/core`              | [AGENTS.md](packages/core/AGENTS.md)                                                    | Product-domain policies and services, separated from API transport.                  |
| `packages/deesse`            | [AGENTS.md](packages/deesse/AGENTS.md)                                                  | First-party Deesse runtime construction and product framework configuration.        |
| `packages/cache`             | [AGENTS.md](packages/cache/AGENTS.md)                                                   | Private Upstash cache operations and reusable rate-limit helpers.                   |
| `packages/contracts`         | [AGENTS.md](packages/contracts/AGENTS.md)                                               | Versioned Zod wire contracts shared by the API, the CLI and the web app.            |
| `packages/registry`          | [AGENTS.md](packages/registry/AGENTS.md)                                                | Template descriptor contracts and shared registry interpretation.                   |
| `packages/email`             | [AGENTS.md](packages/email/AGENTS.md)                                                   | Email transports (console in dev, Resend in production) and React Email templates.  |
| `packages/ui`                | [AGENTS.md](packages/ui/AGENTS.md)                                                      | shadcn primitives, design tokens and the shared stylesheet.                         |
| `packages/env`               | [AGENTS.md](packages/env/AGENTS.md)                                                     | Zod-validated environment variables, server and client.                             |
| `packages/cookies`           | [AGENTS.md](packages/cookies/AGENTS.md)                                                 | Cookie consent UI.                                                                  |
| `packages/utils`             | [AGENTS.md](packages/utils/AGENTS.md)                                                   | Shared helpers.                                                                     |
| `.oxlintrc.json`             | Repository-wide Oxlint rules, with React and Next.js overrides for frontend workspaces. |
| `packages/typescript-config` | [AGENTS.md](packages/typescript-config/AGENTS.md)                                       | Shared TypeScript presets.                                                          |
| `packages/vitest-config`     | [AGENTS.md](packages/vitest-config/AGENTS.md)                                           | Shared Vitest configuration.                                                        |

### Workspace dependencies

The [workspace architecture reference](WORKSPACES.md) contains the dependency graph and canonical file map. Open it when a task crosses workspace boundaries, and verify its edges against imports when changing those boundaries. The client boundary and other repository-wide invariants remain in this guide.

## Load-bearing invariants

Each of these has already cost a production bug. Breaking one is not a style question.

1. **The product API prefix is defined in exactly one place.** `API_PREFIX` in `packages/deesse/src/api-prefix.ts` is `/api/v1`; `API_BASE_PATH` and its route constants in the API package derive from it. Hono routes are relative to it, the Next.js catch-all at `apps/app/app/api/[[...route]]/route.ts` exposes it, and the oRPC client targets `API_RPC_PATH`. Never hardcode `/api/v1` in an app or a package: import the API transport path.

2. **The Better Auth base path must match the Deesse mount.** The framework derives it as `apiPrefix + "/auth"`; the product passes `API_PREFIX` and its trusted public API origin at construction. `deesse.paths.auth` is the canonical mount and issuer path, and `API_AUTH_PATH` derives from the same prefix. The API host mounts the runtime's resolved path. A mismatch makes every auth URL return 404 in production while the middleware still runs.

3. **The auth schema belongs to the Better Auth CLI.** `packages/database/src/schema/auth.ts` is generated from the product options under `packages/deesse/src/auth/**`, assembled by `packages/deesse/src/index.ts` and the Deesse framework. Never edit it by hand, including to add fields or comments. Change the first-party Deesse auth configuration or plugin, run `pnpm auth:generate`, then create and review the required database migration with `pnpm db:generate` under the migration rules below. The SQL migrations in `packages/database/drizzle/` are generated by `pnpm db:generate`.

4. **Know what breaks a client on a wire contract.** The shapes in `packages/contracts/src/v1/` define the payload of `GET /api/v1/templates`. They use the default Zod object mode, which strips unknown keys, so adding a field does not break a client, optional or required. What breaks a client is removing or renaming a field it knows, changing its type, narrowing the accepted values, or adding a constraint the existing values do not satisfy. Switching the schemas to `.strict()` would make every new field breaking, so the mode is part of the rule.

5. **Organization slugs have a reserved set.** `packages/core/src/auth/organization/policy.ts` rejects slugs that would shadow a top-level route (`account`, `admin`, `api`, `login`, and so on) plus a few product namespaces. Extend that list there, never in a route handler.

6. **The runtime template catalog is persisted.** API template procedures read rows and repository snapshots from `packages/database`; they do not fetch GitHub metadata while serving the catalog. `@workspace/core/templates` owns source URL validation and repository snapshot acquisition, while the API GitHub adapter supplies credentialed REST calls. Invalid sources and provider failures keep their existing API error mapping.

7. **The host allowlist is shared, not duplicated.** `packages/deesse/src/auth/host-allowlist.ts` exports `isHostAllowed()`, consumed both by Better Auth `allowedHosts` and by the API host CORS middleware. Vercel preview access is restricted to the app, web, docs and agent projects in the `aliiibenns-projects` team.

8. **Plugin order and callback semantics in the auth config are deliberate.** `nextCookies()` stays last. The email callbacks are fire-and-forget: they never throw, and they report failures through `logEmailFailure`. The `customSyntheticUser` callback exists so that a synthetic sign-up response has exactly the same shape as a real one, which is what keeps the anti-enumeration guarantee intact.

9. **Applications use clients for stateful backend capabilities.** `apps/*` must not call runtime APIs from `@workspace/deesse` or `@workspace/database`. In `apps/app`, browser code uses the `client` facade from `apps/app/lib/client.ts`: Better Auth calls go through `client.auth.*` and oRPC calls through `client.rpc.*`. Do not import the underlying browser clients directly in app call sites. Server-side auth requests go through an app-owned HTTP client that calls the exposed endpoint and forwards request headers; server-side oRPC uses its server client. Other apps may own their own clients according to their runtime needs. Reads and writes go through typed API clients and the wire contracts. Future stateful services such as cache, queue or storage follow the same boundary: apps call a client, and the client talks to the service through its defined contract. Backend packages remain behind server-side composition. Share client-safe wire types through `packages/contracts`; a direct type-only import from a service package requires a concrete reason and must not pull in runtime code.

10. **The API catch-all must export OPTIONS.** Next.js auto-implements OPTIONS for a route handler that does not export one, and it answers the preflight with a bare 204 that carries no CORS headers, before the request reaches the Hono app. The browser then blocks every cross-origin call to the API that carries a non-simple content type. `apps/app/app/api/[[...route]]/route.ts` exports `OPTIONS` so the preflight reaches the CORS middleware in `packages/api/src/index.ts`.

## Conventions

When working with `@workspace/ui`, consult the public Storybook and its remote documentation MCP at `https://storybook.deessejs.com` when available. Treat the package source and `DESIGN.md` as authoritative if Storybook is unavailable or its documentation differs from the implementation.

### Next.js 16

This version carries breaking changes against what you know from training: renamed conventions, a different file structure, different APIs. Do not write Next.js code from memory. After `pnpm install`, the reference documentation ships inside the workspace at `node_modules/next/dist/docs/`. Read the guide for the feature you are about to touch, and honour the deprecation notices.

Two things bite most often:

- The request guard is `proxy.ts`, not `middleware.ts`. A proxy file cannot declare a route segment runtime, and it always runs on Node.js.
- Route groups such as `(protected)` and `(unprotected)` organize the file system. They never appear in a URL.

### ESM imports

The workspace compiles with `module: NodeNext`. Every relative import carries the explicit `.js` extension, even though the file on disk is a `.ts` file:

```ts
import { API_BASE_PATH } from "./constants/base-path.js"
```

Type-only imports use `import type`, because the compiler runs with `verbatimModuleSyntax`.

In the workspaces listed in `SOURCE_ALIAS_WORKSPACES` (`scripts/oxlint/source-alias.mjs`), internal source modules are imported through the local `@/` alias instead of a relative path. `@/` means the source root of the current workspace, never the monorepo root. The oxlint rule `source-alias/no-relative-source-import` rejects a relative import that resolves inside that root, and the fixture test `scripts/oxlint/source-alias-rules.test.mjs` runs in the CI Lint job. A workspace joins the list only when its own tooling resolves `@/`. `tsc`-emitted packages keep relative imports, because `tsc` does not rewrite the alias in its output.

### Zod at the boundaries

Environment variables, wire payloads and form inputs are validated with Zod. `packages/env` validates the environment, and `packages/contracts` holds the shape of what crosses the wire. The server and the clients import the same contract, so a change to the shape is a compile error on both sides.

### One package per concern

Each domain owns its `packages/<domain>/` workspace with its own dependency tree. When a feature spans several domains (mailing, billing, file uploads, analytics), propose a new package rather than co-locating the code inside a package that only partly owns it. Co-locate only when the code is genuinely a sub-domain of that package.

**Email always goes through `packages/email`.** Deesse auth callbacks and API code may have domain-specific adapters, but they must delegate actual email sending to the email package. Do not create a second provider client, transport or template implementation inside `packages/core` or `packages/api`. `packages/email` owns the transport and message templates.

## Architecture

Each workspace guide describes the architecture of its own workspace. Read it before changing that workspace. Two things cut across all of them:

- **The request path.** A request enters `apps/app` through the catch-all route and reaches the outer Hono composition in `packages/api/src/host.ts`. Deesse mounts the Better Auth handler at `API_AUTH_PATH`; its RPC dispatch forwards once into the product API, where the session middleware resolves the caller. The proxy in `apps/app` resolves the session over HTTP instead of importing the auth runtime, because the Drizzle adapter pulls in `postgres`, which Turbopack cannot bundle.
- **The organizations work.** The plugin is enabled and the tables exist (`organization`, `member`, `invitation`, plus `active_organization_id` on the user). What ships today: slug and name validation, the email-verification gate on creation, the invitation delivery owned by `packages/email`, and the invitation expiry policy. What does not exist yet: the member-management UI. Organization access rules live in `packages/core/src/auth`, not in `apps/app`. This repo started single-tenant and moved to organizations, so do not reintroduce a single-tenant assumption.

## Commands

| Command              | What it does                                                                 |
| -------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`           | Start every application in dev mode.                                         |
| `pnpm build`         | Build every workspace.                                                       |
| `pnpm lint`          | Lint every workspace, zero warnings allowed.                                 |
| `pnpm typecheck`     | Type-check every workspace.                                                  |
| `pnpm test`          | Run the unit test suites.                                                    |
| `pnpm db:generate`   | Diff the schema and write a SQL migration.                                   |
| `pnpm db:migrate`    | Apply the pending migrations.                                                |
| `pnpm db:push`       | Sync the schema directly. Development only.                                  |
| `pnpm db:studio`     | Open Drizzle Studio.                                                         |
| `pnpm auth:generate` | Regenerate the Better Auth schema in `packages/database/src/schema/auth.ts`. |
| `pnpm env:check`     | Validate that the required environment variables are present.                |

Each Next application runs `next dev` on port 3000 and takes the next free port when 3000 is busy.

Gotchas that are not visible in the code:

- pnpm 11 requires an explicit `allowBuilds` entry for every package with a postinstall script (`esbuild`, `sharp`). The value must be the exact package name.
- Shared versions live in the `pnpm-workspace.yaml` catalogs, with `catalogMode: strict`. A bare version inside a workspace package is forbidden: use `catalog:`.
- On Windows, invoke turbo through `pnpm exec turbo` rather than the `turbo` binary.

## Testing

- Unit tests run with Vitest, per workspace: `pnpm --filter @workspace/api test`.
- `packages/database` runs on pg-mem, so the suite needs no Postgres instance.
- End-to-end tests run with Playwright, in `apps/web` and `apps/create-deesse-app`.
- The CI workflows live in `.github/workflows/`: `ci.yml` (lint, typecheck, build, test), the Playwright suites, `drizzle-check`, `db-migration-check`, `react-doctor`, `complexity-report`, `changesets-check`, `vale` (prose linting of the `docs/` folder) and `cli-publish-verify`.

## Git workflow

This repo is staging-first: start from `staging`, work on a branch named `impl/{n}-{slug}`, `chore/{slug}` or `fix/{slug}`, and open the pull request against `staging`. Never push to `main`, never merge into it, and never bypass the branch protection. The progression from `staging` to `main` is a release action rather than a development one, and an agent never performs it. A push to `staging` publishes the canary channel and a push to `main` publishes the latest one. A change that touches the published surface of a package needs a `.changeset/*.md` file. The repository-owned `/create-pr` skill follows this flow.

## Agent tooling

- **Repository skills** live in `.agents/skills/`. Read the relevant `SKILL.md` before using one.
- **Codebase understanding and engineering design** requests route through [deessejs-mode](.agents/skills/deessejs-mode/SKILL.md). Its Investigation playbook is read-only. Its Design playbook routes to [architect](.agents/skills/architect/SKILL.md), [arena](.agents/skills/arena/SKILL.md), [swarm](.agents/skills/swarm/SKILL.md), and [interrogate](.agents/skills/interrogate/SKILL.md) when each adds value.
- **Implementation requests** use the [Build playbook](.agents/skills/deessejs-mode/playbooks/build.md). It routes to Design when architectural decisions are needed, uses [TDD](.agents/skills/tdd/SKILL.md) only for explicit test-first/regression requests or bugs with a clear, cheap test path, and loads [TypeScript best practices](.agents/skills/typescript-best-practices/SKILL.md) for `.ts` and `.tsx` work. Ordinary feature tests follow task risk and contracts, not a TDD ritual.
- **Verification and PR lifecycle** route through `deessejs-mode`: [Verify](.agents/skills/deessejs-mode/playbooks/verify.md), [Opening PR](.agents/skills/deessejs-mode/playbooks/opening-pr.md), [Babysit](.agents/skills/deessejs-mode/playbooks/babysit.md), and [Shipping](.agents/skills/deessejs-mode/playbooks/shipping.md). Local product setup remains owned by [Local App Agent](.agents/skills/local-app-agent/SKILL.md) and its operator guide. Specialized formal verification, blast-radius, and benchmark skills are conditional.
- **Web research** follows the protocol in "Where your facts come from".

## Where the documentation lives

| Content                                                 | Location                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Design system rules, tokens, motion, accessibility      | `DESIGN.md` at the repo root                                                  |
| Cross-workspace dependency graph and canonical file map | `WORKSPACES.md` at the repo root                                              |
| Product documentation                                   | `apps/docs/content/`                                                          |
| Knowledge base                                          | `apps/web/content/knowledge-base/`                                            |
| Internal decision records                              | Use the applicable tracked design guidance; any external system is a destination, not a workflow dependency |
| Setup and usage notes                                   | `apps/*/README.md` and `packages/*/README.md`                                 |
| Release history                                         | The `CHANGELOG.md` of each workspace that publishes, generated by changesets  |

## CodeGraph

- For nontrivial repository code investigation or reasoning, use the appropriate CodeGraph exploration, context, callers, callees, impact, or tests tools early. Use their results to guide source and test reads, then verify conclusions against the actual source and tests. Briefly report what you queried and found, or that CodeGraph was unavailable.
- Skip CodeGraph only when code navigation is unnecessary, such as a docs-only task or a mechanical localized edit to a file the user specified. If the MCP or worktree index is unavailable, initialize the index when possible; otherwise report the blocker and use direct search as a fallback.

# CLI commands

The root command tree is registered in `src/index.ts`. Template, block, and organization handlers are grouped in dedicated subdirectories. Each organization command has its own file; the `index.ts` files assemble each command group, while `shared.ts` files contain reusable helpers.

## Template commands

| File | Command |
| --- | --- |
| `template/index.ts` | Registers the `template` namespace, its `templates` alias, help text, and subcommands. |
| `template/list.ts` | `deessejs template list`: list available templates. |
| `template/info.ts` | `deessejs template info`: show details for one template. |
| `template/init.ts` | `deessejs template init`: create a project from a template and optionally install dependencies. |
| `template/version.ts` | `deessejs template version`: bump the local template descriptor version. |
| `template/releases.ts` | `deessejs template releases`: list managed releases. |
| `template/publish.ts` | Defines the shared publish action and registers `deessejs template publish`. The block publish command reuses this action. |

The three handlers for `list`, `info`, and `init` are registered by `template/index.ts`. That file also adds the command objects exported by `version.ts`, `releases.ts`, and `publish.ts`.

## Other commands

| File | Command or responsibility |
| --- | --- |
| `add.ts` | `deessejs add`: add a published, GitHub, or local block to a configured project package. |
| `block/index.ts` | Registers the `block` namespace and assembles its subcommands. |
| `block/info.ts` | `deessejs block info`: show details for a block. |
| `block/check.ts` | `deessejs block check`: validate a block descriptor and referenced files. |
| `block/publish.ts` | `deessejs block publish`: publish a local block release. |
| `cache.ts` | `deessejs cache clear`: remove cached API responses while preserving authentication state. |
| `organization/index.ts` | Registers the `organization` command and its subcommands. |
| `organization/list.ts` | `deessejs organization list`: list memberships and show the selected organization. |
| `organization/use.ts` | `deessejs organization use`: select the active organization. |
| `organization/current.ts` | `deessejs organization current`: show the active organization. |
| `organization/info.ts` | `deessejs organization info`: show membership details and role. |
| `organization/create.ts` | `deessejs organization create`: create an organization. |
| `organization/shared.ts` | Shared authentication, error mapping, and output helpers for organization commands. |
| `organization/template/index.ts` | Registers the organization template subcommands. |
| `organization/template/list.ts` | `deessejs organization template list`: list templates owned by an organization. |
| `organization/template/info.ts` | `deessejs organization template info`: show one organization-owned template. |
| `organization/template/request-listing.ts` | `deessejs organization template request-listing`: submit a template for catalog review. |
| `organization/template/add.ts` | `deessejs organization template add`: add a template to an organization. |
| `organization/template/shared.ts` | Shared setup and output helpers for organization template commands. |
| `update.ts`, `update/` | `deessejs update` and `upgrade`: start the CLI self-update workflow. |
| `auth/` | `deessejs auth login`, `status`, and `logout`: manage the stored device-login session. |

## Workflow locations

- Template project creation: `template/init.ts` calls `../../utils/resolve-template.ts`, `../../utils/template-plan.ts`, `../../utils/project-config.ts`, and `../../utils/materialize.ts`.
- Block inspection: `block/info.ts` and `block/check.ts` call `../../utils/resolve-block-info.ts` for block details and validation. `block/publish.ts` reuses the publish action exported by `template/publish.ts`.
- Block addition: `add.ts` calls `../utils/add-block.ts`, which resolves the source, builds a change plan, and applies it after confirmation.
- Server requests: follow calls into `../api/`. Terminal formatting and failures go through `../output/` and `../errors/`.

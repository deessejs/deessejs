# CLI commands

The root command tree is registered in `src/index.ts`. Template handlers and their namespace registration live in `template/`. The `block/` directory contains the block command group and its publish subcommand; auth and self-update handlers have their own subdirectories.

## Template commands

| File | Command |
| --- | --- |
| `template/index.ts` | Registers the `template` namespace, its `templates` alias, help text, and subcommands. |
| `template/list.ts` | `deessejs template list`: list available templates. |
| `template/info.ts` | `deessejs template info`: show details for one template. |
| `template/init.ts` | `deessejs template init`: create a project from a template and optionally install dependencies. |
| `template/version.ts` | `deessejs template version`: bump the local template descriptor version. |
| `template/releases.ts` | `deessejs template releases`: list managed releases. |
| `template/publish.ts` | `deessejs template publish`: publish a local template release. |

The three handlers for `list`, `info`, and `init` are registered by `template/index.ts`. That file also adds the command objects exported by `version.ts`, `releases.ts`, and `publish.ts`.

## Other commands

| File | Command or responsibility |
| --- | --- |
| `add.ts` | `deessejs add`: add a published, GitHub, or local block to a configured project package. |
| `block/index.ts` | Registers `deessejs block info`, `block check`, and the block publish subcommand. |
| `block/publish.ts` | `deessejs block publish`: publish a local block release. |
| `cache.ts` | `deessejs cache clear`: remove cached API responses while preserving authentication state. |
| `organization.ts` | `deessejs organization ...`: select and inspect the active organization and manage organization-owned templates. |
| `update.ts`, `update/` | `deessejs update` and `upgrade`: start the CLI self-update workflow. |
| `auth/` | `deessejs auth login`, `status`, and `logout`: manage the stored device-login session. |
| `publish-command.ts` | Shared Commander action and output handling used by template and block publish commands. |

## Workflow locations

- Template project creation: `template/init.ts` calls `../../utils/resolve-template.ts`, `../../utils/template-plan.ts`, `../../utils/project-config.ts`, and `../../utils/materialize.ts`.
- Block inspection: `block/index.ts` calls `../../utils/resolve-block-info.ts` for `info` and `check` behavior. `block/publish.ts` uses the shared `publish-command.ts` action.
- Block addition: `add.ts` calls `../utils/add-block.ts`, which resolves the source, builds a change plan, and applies it after confirmation.
- Server requests: follow calls into `../api/`. Terminal formatting and failures go through `../output/` and `../errors/`.

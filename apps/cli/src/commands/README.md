# CLI commands

The command tree is registered in `src/index.ts`. Files here define the command names, arguments, options, and action handlers. Most handlers call `src/api/` for server data or `src/utils/` for local project and template operations.

## Command map

| File | Command or responsibility |
| --- | --- |
| `add.ts` | `deessejs add`: add a published, GitHub, or local block to a configured project package. |
| `block.ts` | `deessejs block info` and `block check`: inspect block details and validate its descriptor and assets. |
| `cache.ts` | `deessejs cache clear`: remove cached API responses while preserving authentication state. |
| `info.ts` | `deessejs template info`: show details for one template. |
| `init.ts` | `deessejs template init`: create a project from a template and optionally install its dependencies. |
| `list.ts` | `deessejs template list`: list templates available to the CLI. |
| `organization.ts` | `deessejs organization ...`: select and inspect the active organization, manage organizations, and inspect organization-owned templates. |
| `publish.ts` | `deessejs template publish` and `block publish`: publish a local template or block release. |
| `releases.ts` | `deessejs template releases`: list releases for a template. |
| `update.ts` | `deessejs update` and `upgrade`: start the CLI self-update workflow. Details are split into `update/`. |
| `version.ts` | `deessejs template version`: bump the version in the local template descriptor. |
| `auth/` | `deessejs auth login`, `status`, and `logout`: start device login, check the stored session, and sign out. |

## Template initialization path

`init.ts` resolves a catalog template or GitHub repository, requests an installation plan, validates or creates `deesse.json`, then writes the selected files. With dependency installation enabled, it detects the package manager and runs its install command.

Follow calls from `init.ts` to `../utils/resolve-template.ts`, `template-plan.ts`, `project-config.ts`, and `materialize.ts`. Template API reads are in `../api/`.

## Block addition path

`add.ts` parses the source, target, and confirmation options, then calls `../utils/add-block.ts`. That workflow resolves the block, builds a plan of file and dependency changes, shows a preview when requested, and applies the plan after confirmation.

For changes, edit the command file for its arguments or output flow. Follow into `../api/` for server requests, `../utils/` for workflow steps, `../output/` for formatting, and `../errors/` for failure handling.

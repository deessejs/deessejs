# CLI commands

This folder defines the commands users can run. A command module describes its name, arguments, options, and action, then connects that interface to the code that performs the work.

The command tree is assembled in `src/index.ts`. To understand a feature, start at its command module and follow any calls into `src/api/` or `src/utils/`. Command modules may coordinate a workflow, while helpers hold steps reused by multiple commands or too detailed for the command interface.

## Command map

| File | Command or responsibility |
| --- | --- |
| `add.ts` | `deessejs add`: add a published, GitHub, or local block to a configured project package. |
| `block.ts` | `deessejs block info` and `block check`: inspect block details and validate its descriptor and assets. |
| `cache.ts` | `deessejs cache clear`: remove cached API responses while preserving authentication state. |
| `info.ts` | `deessejs template info`: show details for one template. |
| `init.ts` | `deessejs template init`: create a project from a template and optionally install its dependencies. |
| `list.ts` | `deessejs template list`: list templates available to the CLI. |
| `organization.ts` | `deessejs organization ...`: manage organization context and inspect organization-owned templates. |
| `publish.ts` | `deessejs template publish` and `block publish`: publish a local template or block release. |
| `releases.ts` | `deessejs template releases`: list releases for a template. |
| `update.ts` | `deessejs update` and `upgrade`: start the CLI self-update workflow. Details are split into `update/`. |
| `version.ts` | `deessejs template version`: bump the version in the local template descriptor. |
| `auth/` | `deessejs auth login`, `status`, and `logout`: user-facing authentication commands. |

## Two common workflows

### Create a project from a template

`init.ts` resolves the requested catalog entry or GitHub repository, asks the template planning helpers to select files, validates the project configuration, then writes the selected files. If dependency installation is enabled, it detects the package manager and runs its install command.

Follow the implementation into `src/utils/resolve-template.ts`, `template-plan.ts`, `project-config.ts`, and `materialize.ts`. API lookup functions are in `src/api/`.

### Add a block to a project

`add.ts` reads the source, target, and confirmation options, then delegates the operation to `src/utils/add-block.ts`. That workflow resolves the block, builds a plan of file and dependency changes, shows a preview when requested, and applies the plan after confirmation.

## Change guide

- Add or change the CLI syntax and options in the command module, then check its registration in `src/index.ts`.
- Change shared network requests in `src/api/`.
- Change reusable file, source, or installation behavior in `src/utils/`.
- Change terminal formatting in `src/output/` and error behavior in `src/errors/`.

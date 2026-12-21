# CLI commands

The root command tree is registered in `src/index.ts`. Every command group lives in its own directory, and each command has a dedicated file containing its output matrix and exported command with the action callback inline. Keep command outcome types directly in the `commandOutput<Outcome<...>>` declaration, and put presentation logic in the matrix callbacks. A group's `index.ts` imports and registers its command files; `shared.ts` files hold helpers used by more than one command.

## Template commands

| File                                                | Command                                                                                                                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `template/index.ts`                                 | Registers the `template` namespace, its `templates` alias, help text, and subcommands.                                                                               |
| `template/list.ts`                                  | `deessejs template list`: list available templates.                                                                                                                  |
| `template/info.ts`                                  | `deessejs template info`: show details for one template.                                                                                                             |
| `template/init.ts`                                  | `deessejs template init`: create a project from a template and optionally install dependencies.                                                                      |
| `template/version/index.ts`                         | Registers the `deessejs template version` group.                                                                                                                     |
| `template/version/patch.ts`, `minor.ts`, `major.ts` | `deessejs template version <patch\|minor\|major>`: bump the local template descriptor version.                                                                       |
| `template/releases.ts`                              | `deessejs template releases`: list managed releases.                                                                                                                 |
| `template/publish.ts`                               | Registers `deessejs template publish` with its inline action callback. The block publish command calls the same publish implementation from its own inline callback. |

The `template/index.ts` file registers the command objects from its sibling files and the nested `version/` group.

## Other commands

| File                                                | Command or responsibility                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `block/index.ts`                                    | Registers the `block` namespace and assembles its subcommands.                             |
| `block/add.ts`                                      | `deessejs block add`: install a block into a configured project package.                  |
| `block/info.ts`                                     | `deessejs block info`: show details for a block.                                           |
| `block/check.ts`                                    | `deessejs block check`: validate a block descriptor and referenced files.                  |
| `block/publish.ts`                                  | `deessejs block publish`: publish a local block release.                                   |
| `cache/index.ts`                                    | Registers the `cache` namespace and its subcommands.                                       |
| `cache/clear.ts`                                    | `deessejs cache clear`: remove cached API responses while preserving authentication state. |
| `auth/index.ts`                                     | Registers the `auth` namespace and its subcommands.                                        |
| `auth/login.ts`, `auth/status.ts`, `auth/logout.ts` | `deessejs auth login`, `status`, and `logout`: manage the stored device-login session.     |
| `organization/index.ts`                             | Registers the `organization` command and its subcommands.                                  |
| `organization/list.ts`                              | `deessejs organization list`: list memberships and show the selected organization.         |
| `organization/use.ts`                               | `deessejs organization use`: select the active organization.                               |
| `organization/current.ts`                           | `deessejs organization current`: show the active organization.                             |
| `organization/info.ts`                              | `deessejs organization info`: show membership details and role.                            |
| `organization/create.ts`                            | `deessejs organization create`: create an organization.                                    |
| `organization/shared.ts`                            | Shared authentication, error mapping, and output helpers for organization commands.        |
| `organization/template/index.ts`                    | Registers the organization template subcommands.                                           |
| `organization/template/list.ts`                     | `deessejs organization template list`: list templates owned by an organization.            |
| `organization/template/info.ts`                     | `deessejs organization template info`: show one organization-owned template.               |
| `organization/template/request-listing.ts`          | `deessejs organization template request-listing`: submit a template for catalog review.    |
| `organization/template/add.ts`                      | `deessejs organization template add`: add a template to an organization.                   |
| `organization/template/shared.ts`                   | Shared setup and output helpers for organization template commands.                        |
| `project/index.ts`                                   | Registers organization project inspection commands.                                       |
| `project/list.ts`                                    | `deessejs project list`: list imported projects for a member organization.                 |
| `project/info.ts`                                    | `deessejs project info`: show one project scoped to a member organization.                |
| `project/shared.ts`                                  | Authenticated project client, error mapping and human output helpers.                      |
| `update.ts`, `update/`                              | `deessejs update` and `upgrade`: start the CLI self-update workflow.                       |

## Workflow locations

- Template project creation: `template/init.ts` calls `../../utils/resolve-template.ts`, `../../utils/template-plan.ts`, `../../utils/project-config.ts`, and `../../utils/materialize.ts`.
- Block inspection: `block/info.ts` and `block/check.ts` call `../../utils/resolve-block-info.ts` for block details and validation. `block/publish.ts` reuses the publish action exported by `template/publish.ts`.
- Block addition: `block/add.ts` calls `../../utils/add-block.ts`, which resolves the source, builds a change plan, and applies it after confirmation.
- Server requests: follow calls into `../api/`. Terminal formatting and failures go through `../output/` and `../errors/`.

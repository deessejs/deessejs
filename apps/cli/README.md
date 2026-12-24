# @deessejs/cli

CLI for the DeesseJS template registry and block sources.

Requires Node.js 22.14 or later.

## Install

The package is published as `@deessejs/cli` and exposes the `deessejs` executable:

```bash
npx @deessejs/cli@latest <command>
```

Other release channels:

- `@canary`: on-demand pre-release of the current `staging` branch. Published by the `release.yml` workflow via `workflow_dispatch` with the `canary` input. Install with `npx @deessejs/cli@canary <command>`.
- Per-PR previews: every PR gets a SHA-keyed ephemeral preview via [pkg.pr.new](https://pkg.pr.new). The install URL is posted as a sticky comment on the PR by the `cli-preview.yml` workflow.

## Commands

| Command                                           | Role                                                            |
| ------------------------------------------------- | --------------------------------------------------------------- |
| `deessejs template init <slug-or-github-url> [destination]` | Create a project from a catalog template or a GitHub repository |
| `deessejs template version <patch\|minor\|major>` | Bump the local template descriptor version                      |
| `deessejs template list`                          | List available templates                                        |
| `deessejs template info <slug-or-github-url>`     | Show validated descriptor details for a template                |
| `deessejs cache clear`                            | Clear cached template catalog data                              |
| `deessejs block info <source>`                    | Show a validated block descriptor summary                       |
| `deessejs block check [source]`                   | Validate a block descriptor and its referenced assets           |
| `deessejs block add <source> --target <id>`       | Preview and add a block to a configured package target          |
| `deessejs block add <source> [--name <name>]`    | Preview and add a standalone workspace app block                |
| `deessejs organization list`                      | List organizations the signed-in user belongs to                |
| `deessejs organization use <slug>`                | Select the active organization for the server session           |
| `deessejs organization current`                   | Show the active, unset, or stale organization selection         |
| `deessejs organization info <slug>`               | Show one of the signed-in user's organizations                  |
| `deessejs organization create <name>`             | Create an organization                                          |
| `deessejs project list --organization <slug>`      | List projects imported into an organization                     |
| `deessejs project info <project-id> --organization <slug>` | Show one project imported into an organization          |
| `deessejs update` / `deessejs upgrade`            | Check for and install a CLI update                              |

## Examples

`template` is the canonical command group. The previous `templates` spelling remains available as an alias.

```bash
deessejs template list
deessejs template list --category saas --json
deessejs template info saas-starter --json
deessejs template info https://github.com/owner/repository --ref main
deessejs cache clear
deessejs template info saas-starter --refresh
deessejs block info ./blocks/upstash-redis
deessejs block info https://github.com/deessejs/blocks/tree/main/upstash-redis --json
deessejs block check ./blocks/upstash-redis
deessejs block check https://github.com/deessejs/blocks/upstash-redis --json
deessejs block add upstash-redis --target web --dry-run
deessejs block add ./blocks/upstash-redis --target web
deessejs block add https://github.com/acme/blocks/tree/main/cache --target web --ref main
deessejs block add ./apps/cli/test/fixtures/workspace-app-block --name handbook --dry-run
deessejs block add ./apps/cli/test/fixtures/workspace-app-block --name handbook --yes --install
deessejs template init saas-starter
deessejs template init saas-starter my-app
deessejs template init saas-starter . --no-install
deessejs template init saas-starter --ref develop --no-install
deessejs template init https://github.com/owner/repository
deessejs template init saas-starter --verbose
deessejs template version patch
deessejs template version minor
deessejs template version major
deessejs auth login
deessejs organization list
deessejs organization use acme
deessejs organization current
deessejs organization info acme
deessejs organization create "Acme Studio"
deessejs organization list --json
deessejs organization template list acme --json
deessejs organization template info acme starter-kit
deessejs organization template add acme --slug starter-kit --name "Starter Kit" --repository https://github.com/acme/starter-kit --category saas
deessejs organization template add acme --source managed --slug internal-starter --name "Internal Starter" --category saas
deessejs project list --organization acme
deessejs project info 4c2... --organization acme --json
```

`init` accepts a catalog slug or an HTTPS URL to a GitHub repository root. Both forms use the repository's root `deesse-template.json` to select the files to create. The descriptor must be present and valid; there is no Git clone fallback. `--ref` selects a branch or other Git ref. `--force` allows an existing empty target directory; it never removes existing files.

If the selected files include a root `deesse.json`, `init` validates it against project config V1 and preserves its contents. If the template does not include one, `init` creates a default config with the project schema URL and `formatVersion: 1`.

`info` accepts a catalog slug or GitHub repository URL and shows the same descriptor fields for both. GitHub-backed slugs read the root `deesse-template.json` through GitHub's Contents API. Managed-only entries read the descriptor from their latest published archive and report a clear error before the first release. `--ref` applies to GitHub sources only. With `--json`, the result contains the validated `descriptor` and source identity.

Organization templates may use `--source managed` and omit `--repository`. Publish their first archive from a clean local template project with `deessejs template publish --slug <slug> --destination <organization>`. A managed template appears as not installable until that first release is sealed. GitHub-backed initialization and community listing review remain separate flows.

`deessejs template version patch|minor|major` reads `deesse-template.json` in the current directory and updates only its `version` field. It accepts canonical stable `MAJOR.MINOR.PATCH` versions with no prefix, prerelease, build metadata, or leading zeroes. Overflow beyond JavaScript's safe integer limit is rejected without changing the descriptor. The command is local-only and does not publish a release.

Catalog list and targeted template detail responses used by `list` and `info` are cached locally for five minutes. `--refresh` bypasses and refreshes that cache. `init` always resolves current template details. `deessejs cache clear` removes cached response files under `~/.deessejs/` and preserves authentication state.

`block info` accepts a local block directory, a public HTTPS GitHub repository URL, a shorthand GitHub directory URL such as `https://github.com/owner/repository/block`, or a canonical `/tree/<ref>/<block-path>` URL. It resolves a remote ref to a commit before reading the root `deesse-block.json` and the package manifests declared by its file mappings. It does not modify a project, install dependencies or execute package scripts. `--json` returns the descriptor, package summaries and source identity.

`block check` accepts the same local and GitHub sources and defaults to the current directory when no source is given. It validates the descriptor and reads every file declared in `install.files`, including package manifests. It reports all unreadable assets without writing to the project, installing dependencies or executing package scripts. Use `--json` for stable diagnostic codes and source paths.

Organization commands require an active session from `deessejs auth login`. `list` and `info` use Better Auth's authenticated organization endpoints and only show organizations the caller belongs to. `list` marks the organization selected on the server session and returns `active: true|false` for each organization in JSON. `use <slug>` selects a membership on the Better Auth server session, then confirms the selection. `current` reports whether that session selection is active, unset, or stale. These commands never store a duplicate selection in `auth.json`. `create` proposes a slug from the name, then sends the name and slug through DeesseJS's authenticated provisioning API. The server validates the slug, resolves collisions and returns the stored slug. Creating an organization does not change the active organization. Each command accepts `--json` for scripting.

Selecting an organization does not assign a Pro seat. Protected managed template info and initialization still require an active organization with a Pro subscription and a seat assigned to your membership. The server checks access for every protected release request.

`organization template list <organization-slug>` lists all templates owned by that organization that the signed-in user can access, including templates that have not been submitted for publication. `info <organization-slug> <template-slug>` shows one owned template. Both expose review and publication state independently from organization ownership. `add <organization-slug>` requires `--slug`, `--name`, `--repository` and `--category`; optional metadata uses `--description`, repeatable `--label` (repeat the option for each label) and `--license`. The API validates the public GitHub repository and requires an organization owner or admin. Adding a template creates an organization-owned entry; it does not publish it. Use `--json` for scripting.

`deessejs project list --organization <slug>` lists only GitHub projects imported into that organization. `deessejs project info <project-id> --organization <slug>` shows repository metadata and the latest validation status. Both require a signed-in organization member and support `--json`; a project outside the requested organization is reported as not found in that organization. A missing validation check is shown as needing revalidation, and its last check time is `never`.

`deessejs update` and its `upgrade` alias check the npm `latest` dist-tag, which is the stable release channel. A recognized global npm or pnpm installation is updated through its owning package manager. A local dependency or an installation whose location cannot be identified is left unchanged; the command prints a manual global install command instead. For ephemeral launches, rerun the launcher to use the new version:

```bash
npx @deessejs/cli@latest update
pnpm dlx @deessejs/cli@latest update
```

The command emits one JSON result by default. Pass `--output text` or `--verbose` for human-readable output. Registry/network failures produce a structured JSON error and nonzero exit status (or a readable error in text mode). Package-manager failures produce `status: "update-failed"`, include a recovery command, and return nonzero; child-process diagnostics are written to stderr so they do not corrupt JSON stdout.

By default, `init` hides package manager logs and writes its JSON result to stdout. Pass `--verbose` to print the resolved template source, ref, destination, commit, and selected file count, as well as the full package manager output when installation runs. Verbose details go to stderr so `--json` keeps stdout machine-readable. The details are also shown with `--no-install`.

## Adding blocks

`block add` accepts a published block slug, a supported HTTPS GitHub repository/directory URL, or a local block directory. Remote Git refs resolve to immutable commits. Package blocks require `--target <id>` from `deesse.json` `packageTargets`; the configured root must contain an existing package manifest. Workspace app blocks declare one new app output and do not require or modify a package target. They require a pnpm workspace, check that the descriptor's app root and chosen name match the workspace include and exclude patterns, and reject existing workspace package names and destination directories. Their default name comes from the block descriptor; `--name` changes both the app directory basename and its package manifest name. Names must match the lowercase identifier format. The app owns its dependencies. The CLI does not add root scripts, catalog entries, lockfile edits, or CI workflows.

Both block forms preview planned files, declarative host edits where applicable, dependencies, environment declarations, and installation state, then ask for confirmation. Use `--dry-run` to preview without writing, or `--yes` to apply non-interactively. For workspace app blocks, `--install` runs `pnpm install` from the workspace root after applying files. If install fails, the files remain applied and the command reports the recovery command. Re-adding the same source revision to the same target or app name is a no-op. A newer revision requires a future explicit update command.

Block descriptor V1 supports `install.files[].to.package` for files inside a newly declared output package, `to.packagePath` for new files inside a host package declared in `deesse.json` `packageTargets`, and `to.workspaceApp` for one standalone app under a pnpm workspace. The workspace app facility is generic; the official Fumadocs block is maintained separately in `deessejs/blocks` and depends on a CLI release containing this output contract. Existing package targets must contain a readable `package.json`; mapped destination files must not already exist. Optional `install.integrations` contains typed operations against existing files: `registerRuntimePlugin`, `mergeAdminPages`, and `addCssImport`. Integration target paths may name any existing in-project package root with a readable `package.json`, including `packages/deessejs` even when it is not a CLI package target. These operations only add declared imports and registrations, preserve unrelated source, are idempotent, and fail planning when the expected source shape is ambiguous. They never execute block-authored scripts. V1 blocks using the original `package` target remain valid.

For `upstash-redis`, the selected consumer target (for example `web` at `apps/web`) is distinct from the block output package at `packages/cache`. The planner checks declared workspace packages and pnpm catalog entries before writes, links the output package to the selected consumer, and adds missing `UPSTASH_REDIS_REST_URL=` and `UPSTASH_REDIS_REST_TOKEN=` declarations to `.env.example`. Configure real credentials yourself. The CLI never reads or modifies `.env`, stores secret values, or provisions an Upstash account.

## Output formats

Run a command with `--help` to see its supported formats. Auth, block (including `block add`), organization (including organization templates), template catalog, and update commands default to JSON. Cache clear and template version bumps produce text and accept `--output text`.

| Flags on a command supporting JSON and text | Result | Diagnostics |
| --- | --- | --- |
| No flags, `--json`, or `--output json` | JSON | Normal |
| `--output text` | Text | Normal |
| `--verbose` or `--output text --verbose` | Text | Verbose |
| `--json --verbose` or `--output json --verbose` | JSON | Verbose |

An unsupported format or a conflict such as `--json --output text` fails before the operation starts.

```sh
deessejs organization template list acme --output text
deessejs template init saas-starter --output json --verbose > result.json
```

### Lifecycle and streams

Each executable command returns a success, failure, or cancellation outcome with an exit code. The shared runtime starts one invocation, accepts progress while it is running, and dispatches one terminal outcome. A rejected operation enters failure. A second start or an event after completion is invalid.

`commandOutput()` defines pure renderers for each supported format. The runtime selects a renderer from the event row, handles serialization, and stops its spinner before writing a terminal result.

| Event | JSON | Text |
| --- | --- | --- |
| Start and progress | Normally silent on stdout. Supported diagnostics use stderr. | Interactive phases can show a delayed spinner on stderr. Prompts and progress also use stderr. |
| Success | Command result on stdout, including a normal no-session result from `auth status` (exit 0). | Command-specific table, summary, or notice. |
| Failure | Command-specific error or validation report. An invalid `block check` returns the validation report on stdout and exits 1. | Error diagnostic on stderr or a completed validation report on stdout. |
| Cancellation | Declining a `block add` prompt writes a result with `cancelled: true` and exits 0. | Cancellation message on stdout, exit 0. |

**Device authorization is a streaming exception.** With JSON output and `auth login --no-open`, the CLI writes a `device_authorization_pending` object to stdout as soon as it has the verification URL and user code. The consumer can display those values while login is still polling. A terminal result follows when the flow finishes. Consumers must read successive JSON values: each is pretty-printed and newline-terminated, so a line is not a record boundary. With browser opening enabled, login omits the pending JSON event.

## License

MIT.

## Related

- **Uses**: [`@workspace/api`](https://github.com/deessejs/deessejs/blob/staging/packages/api/README.md), [`@workspace/contracts`](https://github.com/deessejs/deessejs/blob/staging/packages/contracts/README.md)
- **Bundles**: the workspace dependencies into the published package at build time, so nothing is resolved at run time

<!-- Vercel selective-build deployment test: cli-only -->

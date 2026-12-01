# CLI source map

This directory contains the implementation of the `deessejs` command line. For installation, usage, and command examples, see the [CLI README](../README.md).

## Directories

| Directory | Purpose |
| --- | --- |
| `api/` | Contains the CLI's calls to DeesseJS for template lookup and organization operations. It validates server responses and uses the local response cache where configured. See the [API guide](api/README.md). |
| `cache/` | Stores recent API responses under `~/.deessejs/` so template catalog and detail reads can be reused. Authentication state is stored in a separate file. |
| `commands/` | Implements the handlers registered in `index.ts`. Template handlers are grouped in `commands/template/`, and block handlers in `commands/block/`; organization, auth, and update handlers also have dedicated subfolders. See the [command guide](commands/README.md). |
| `constants/` | Defines the CLI process exit values. `EXIT_ERROR` is used when a `CliError` reaches the central handler; see the [constants guide](constants/README.md). |
| `errors/` | Defines `CliError`, the stable error codes, and helpers for common failures such as missing templates, network errors, and invalid sources. |
| `lib/` | Contains the authentication implementation used by login and protected organization operations. The [authentication guide](lib/auth/README.md) follows the device flow and stored session. |
| `output/` | Formats template, block, and organization results as JSON or terminal tables, and prints CLI errors to stderr. |
| `utils/` | Implements reusable template and block workflows, including source resolution, installation planning, safe file writes, and package-manager execution. See the [utilities guide](utils/README.md). |
| `version/` | Calls the DeesseJS version endpoint and warns when the installed CLI is below the server's minimum supported version. Network failure in this check does not stop a command. |

## Entry points

- `index.ts` registers the root command tree and provides the final `CliError` handler. `commands/template/index.ts`, `commands/block/index.ts`, and `commands/organization/index.ts` register their namespaces with their subcommands.
- `template-command-args.ts` normalizes the `template` namespace and its `templates` alias before dispatching to command handlers.

## Tracing a feature

Start at the command registration in `index.ts`, follow it to a handler in `commands/`, then follow that handler into `api/` or `utils/`. Results go through `output/`; expected failures use `errors/`.

# CLI source map

This directory contains the implementation of the `deessejs` command line. For installation, usage, and command examples, see the [CLI README](../README.md).

## Directories

| Directory | Purpose |
| --- | --- |
| `api/` | The API is the server interface the CLI calls to get or change information. The code here sends requests for template data and organization actions, then shapes the answers into typed data that command handlers can use. See the [API guide](api/README.md). |
| `cache/` | Keeps recent API responses on disk so the CLI can reuse them instead of requesting the same data again. It contains the helpers for locating, reading, writing, and clearing those response files. Authentication data is stored separately. |
| `commands/` | Defines the commands people run and connects their arguments to the work each command performs. See the [command guide](commands/README.md). |
| `constants/` | Holds small values shared across the CLI. It currently defines the process exit codes used to signal success or failure to the operating system and scripts. See the [constants guide](constants/README.md). |
| `errors/` | Defines the CLI's error type, error codes, and helpers for creating common failures. Commands use these errors to report a useful message and a consistent code when something goes wrong. |
| `lib/` | Holds lower-level support code used by the commands. In this CLI, it contains authentication: `lib/auth/flow/` handles browser-approved device login, and `lib/auth/store/` saves the session token and supports authenticated requests. See the [authentication guide](lib/auth/README.md). |
| `output/` | Formats command results for people and scripts. It provides JSON and error output, plus tables for templates, blocks, and organizations. |
| `utils/` | Holds reusable operations that support commands but are not commands themselves. These include resolving local or remote sources, preparing and applying template or block installation plans, reading project configuration, detecting package managers, and running subprocesses. See the [utilities guide](utils/README.md). |
| `version/` | Checks the server's minimum supported CLI version and warns if the installed version is too old. The check is best-effort, so a network or server failure does not prevent the command from running. |

## Entry points

- `index.ts` creates the Commander program and registers the CLI commands. It is the place to see how the command tree is wired together.
- `template-command-args.ts` handles the `template` namespace and its `templates` alias. It normalizes those arguments before passing them to the existing command handlers.

## Tracing a feature

A useful starting path is: find the command registration in `index.ts`, follow it to a handler in `commands/`, then follow that handler into `api/` or `utils/`. The handler eventually formats a result through `output/` or reports a failure through `errors/`.

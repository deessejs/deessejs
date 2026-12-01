# CLI source map

This directory contains the implementation of the `deessejs` command line. For installation, usage, and command examples, see the [CLI README](../README.md).

## Directories

| Directory | Purpose |
| --- | --- |
| `api/` | Typed API client and functions for reading registry data and calling DeesseJS endpoints. |
| `cache/` | Local response cache files and their location under `~/.deessejs/`. |
| `commands/` | Command definitions and command handlers. `commands/auth/` contains login, logout, and status commands. `commands/update/` contains the self-update workflow. |
| `constants/` | Shared CLI constants, including process exit codes. |
| `errors/` | Typed CLI errors, error codes, and error factories. |
| `lib/` | Lower-level authentication support. `lib/auth/flow/` implements the browser-based device login flow, while `lib/auth/store/` stores the session and provides authenticated requests. |
| `output/` | JSON, error, and human-readable output helpers, including tables. |
| `utils/` | Shared operations used by commands, such as resolving template and block sources, preparing installation plans, handling files, and detecting package managers. |
| `version/` | Best-effort checks that warn when the installed CLI is below the server's minimum supported version. |

## Entry points

- `index.ts` creates the Commander program and registers the CLI commands.
- `template-command-args.ts` normalizes the `template` command namespace and its `templates` alias before dispatching to command handlers.

# CLI exit codes

`exit.ts` defines the process result used by the CLI:

| Constant | Value | Use in this project |
| --- | ---: | --- |
| `EXIT_SUCCESS` | `0` | Names the success status for a completed command. |
| `EXIT_ERROR` | `1` | Returned by `CliError.exitCode()` when a handled CLI error reaches the final handler in `src/index.ts`. |

A shell script or CI step can use the process status to decide whether a `deessejs` command succeeded. The detailed cause remains in `CliErrorCode` under `src/errors/`; all handled CLI errors share the process failure status `1`.

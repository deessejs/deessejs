# CLI constants

`exit.ts` defines the process exit codes used by the CLI:

| Constant | Value | Meaning |
| --- | ---: | --- |
| `EXIT_SUCCESS` | `0` | The command completed successfully. |
| `EXIT_ERROR` | `1` | The command failed. |

The operating system receives this number when the CLI process exits. Shell scripts, CI jobs, and other tools use it to decide whether to continue or report a failure.

These process exit codes are separate from the named `CliErrorCode` values in `src/errors/`. The exit code tells the caller whether the process succeeded; the error code describes the kind of CLI failure.

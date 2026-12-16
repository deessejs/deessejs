import { makeCliError, type CliError } from "@/errors/index.js"

/**
 * The user denied the device-flow authorization in the
 * browser (Better Auth `access_denied` → cli_device_denied).
 */
export const cliDeviceDenied = (): CliError =>
  makeCliError(
    "cli_device_denied",
    "authorization was denied in the browser",
    "run `deesse auth login` again if this was a mistake"
  )

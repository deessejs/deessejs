import { CLI_PACKAGE_NAME } from "./constants.js"
import type { UpdateResult } from "./types.js"

export const formatHumanResult = (result: UpdateResult): string => {
  if (result.status === "up-to-date") {
    return `${CLI_PACKAGE_NAME} is up to date (${result.currentVersion}).`
  }
  if (result.status === "updated") {
    return `Updated ${CLI_PACKAGE_NAME} to ${result.latestVersion}.`
  }
  if (result.status === "update-failed") {
    return `Update to ${result.latestVersion} failed: ${result.message}\nTry again with: ${result.manualCommand}`
  }
  const reason =
    result.installation === "ephemeral"
      ? "This is an ephemeral launcher. Rerun it to use the latest version."
      : "The CLI installation method could not be identified."
  return `Update available: ${result.currentVersion} → ${result.latestVersion}. ${reason}\nRun: ${result.manualCommand}`
}

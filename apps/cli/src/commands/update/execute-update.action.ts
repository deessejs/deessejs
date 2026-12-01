import { success, failure } from "../../output/lifecycle.js"
import { createUpdatePlan, runGlobalUpdate } from "./action.js"
import { detectCliInstallation } from "./installation.js"
import {
  compareStableCliVersions,
  fetchLatestStableCliVersion,
} from "./version.js"
import type { UpdateCheckError } from "./version.js"
import { readPackageVersion } from "../../api/self-version.js"
import { CLI_PACKAGE_NAME } from "./constants.js"
import type {
  UpdateAvailableResult,
  UpdateCommandDependencies,
  UpdateResult,
  UpToDateResult,
} from "./types.js"

const defaultDependencies: UpdateCommandDependencies = {
  readCurrentVersion: readPackageVersion,
  fetchLatestVersion: fetchLatestStableCliVersion,
  detectInstallation: detectCliInstallation,
  runUpdate: runGlobalUpdate,
}

export async function executeUpdateCommand(
  dependencies: UpdateCommandDependencies = defaultDependencies
) {
  const currentVersion = dependencies.readCurrentVersion()
  let latestVersion: string
  try {
    latestVersion = await dependencies.fetchLatestVersion()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const code = isUpdateCheckError(error) ? error.code : "registry_error"
    return failure({ ok: false, code, message })
  }

  const updateAvailable =
    compareStableCliVersions(latestVersion, currentVersion) > 0
  if (!updateAvailable) {
    const result = createUpToDateResult(currentVersion, latestVersion)
    return success(result)
  }

  const installation = await dependencies.detectInstallation()
  const plan = createUpdatePlan(installation, currentVersion, latestVersion)
  const result =
    plan.kind === "run-global-update"
      ? await dependencies.runUpdate(plan)
      : createUpdateAvailableResult(
          plan.installation,
          currentVersion,
          latestVersion,
          plan.manualCommand
        )
  return result.ok ? success(result) : failure(result)
}

export const executeUpdateAction = () => executeUpdateCommand()

/**
 * Builds the no-update result without installation probing or subprocess work.
 *
 * @param currentVersion - Version embedded in the running CLI.
 * @param latestVersion - Stable npm version found by the prior lookup.
 * @returns Typed current-version result for shared output rendering.
 */
const createUpToDateResult = (
  currentVersion: string,
  latestVersion: string
): UpToDateResult => ({
  status: "up-to-date",
  ok: true,
  currentVersion,
  latestVersion,
  channel: "latest",
  updated: false,
})

/**
 * Builds a guidance result when an update exists but this process cannot safely
 * replace a persistent installation.
 *
 * @param installation - Classified unknown or ephemeral execution context.
 * @param currentVersion - Version embedded in the running CLI.
 * @param latestVersion - Newer stable version available.
 * @param manualCommand - Manager-specific install or launcher rerun command.
 * @returns Typed update-available result for shared output rendering.
 */
const createUpdateAvailableResult = (
  installation: "unknown" | "ephemeral",
  currentVersion: string,
  latestVersion: string,
  manualCommand: string
): UpdateAvailableResult => ({
  status: "update-available",
  ok: true,
  currentVersion,
  latestVersion,
  channel: "latest",
  installation,
  updated: false,
  manualCommand,
})

/**
 * Narrows version-lookup failures to their public error-code contract. Other
 * thrown values are treated as registry failures at the command boundary.
 *
 * @param error - Unknown value caught from the version lookup.
 * @returns Whether the error carries a recognized update-check code.
 */
const isUpdateCheckError = (error: unknown): error is UpdateCheckError =>
  typeof error === "object" && error !== null && "code" in error

/**
 * Formats a result for `--verbose`, preserving actionable recovery guidance for
 * failures and ephemeral/unknown installs instead of implying an update ran.
 *
 * @param result - Explicit result state to present.
 * @returns Human-readable message; callers decide which stream receives errors.
 */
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

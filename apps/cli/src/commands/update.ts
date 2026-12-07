import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  type Outcome,
  success,
  failure,
} from "@/output/lifecycle.js"
import {
  createUpdatePlan,
  runGlobalUpdate,
  type UpdateResult,
} from "@/commands/update/action.js"
import { detectCliInstallation } from "@/commands/update/installation.js"
import { CLI_PACKAGE_NAME } from "@/commands/update/constants.js"
import {
  compareStableCliVersions,
  fetchLatestStableCliVersion,
  type UpdateCheckErrorCode,
} from "@/commands/update/version.js"
import type { UpdateCheckError } from "@/commands/update/version.js"
import { readPackageVersion } from "@/api/self-version.js"

const output = (() => {
  const formatHumanResult = (result: UpdateResult): string => {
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

  return commandOutput<
    Outcome<
      UpdateResult,
      UpdateResult | { ok: false; code: UpdateCheckErrorCode; message: string }
    >
  >({
    success: { json, text: (r) => text(formatHumanResult(r)) },
    failure: {
      json,
      text: (r) =>
        "status" in r
          ? text(formatHumanResult(r))
          : diagnostic("Update check failed: " + r.message),
    },
  })
})()

export const updateCommand = command({
  name: "update",
  output,
  handler: async () => {
    const defaultDependencies = {
      readCurrentVersion: readPackageVersion,
      fetchLatestVersion: fetchLatestStableCliVersion,
      detectInstallation: detectCliInstallation,
      runUpdate: runGlobalUpdate,
    }
    const createUpToDateResult = (
      currentVersion: string,
      latestVersion: string
    ) =>
      ({
        status: "up-to-date",
        ok: true,
        currentVersion,
        latestVersion,
        channel: "latest",
        updated: false,
      }) as const
    const createUpdateAvailableResult = (
      installation: "unknown" | "ephemeral",
      currentVersion: string,
      latestVersion: string,
      manualCommand: string
    ) =>
      ({
        status: "update-available",
        ok: true,
        currentVersion,
        latestVersion,
        channel: "latest",
        installation,
        updated: false,
        manualCommand,
      }) as const
    const isUpdateCheckError = (error: unknown): error is UpdateCheckError =>
      typeof error === "object" && error !== null && "code" in error

    const currentVersion = defaultDependencies.readCurrentVersion()
    let latestVersion: string
    try {
      latestVersion = await defaultDependencies.fetchLatestVersion()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const code = isUpdateCheckError(error) ? error.code : "registry_error"
      return failure({ ok: false, code, message })
    }

    const updateAvailable =
      compareStableCliVersions(latestVersion, currentVersion) > 0
    if (!updateAvailable) {
      return success(createUpToDateResult(currentVersion, latestVersion))
    }

    const installation = await defaultDependencies.detectInstallation()
    const plan = createUpdatePlan(installation, currentVersion, latestVersion)
    const result =
      plan.kind === "run-global-update"
        ? await defaultDependencies.runUpdate(plan)
        : createUpdateAvailableResult(
            plan.installation,
            currentVersion,
            latestVersion,
            plan.manualCommand
          )
    return result.ok ? success(result) : failure(result)
  },
})
  .alias("upgrade")
  .description("Check for updates and update a recognized global install")

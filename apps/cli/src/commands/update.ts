import { command } from "../lib/command.js"
import {
  commandOutput,
  json,
  text,
  diagnostic,
  type OutcomeOf,
  success,
  failure,
} from "../output/lifecycle.js"
import { createUpdatePlan, runGlobalUpdate } from "./update/action.js"
import { detectCliInstallation } from "./update/installation.js"
import {
  compareStableCliVersions,
  fetchLatestStableCliVersion,
} from "./update/version.js"
import type { UpdateCheckError } from "./update/version.js"
import { readPackageVersion } from "../api/self-version.js"
import type {
  UpdateAvailableResult,
  UpdateCommandDependencies,
  UpToDateResult,
} from "./update/types.js"
import { formatHumanResult } from "./update/format.js"
import type { ExecuteUpdate } from "./update/update.types.js"

const output = commandOutput<OutcomeOf<ExecuteUpdate>>({
  success: { json, text: (r) => text(formatHumanResult(r)) },
  failure: {
    json,
    text: (r) =>
      "status" in r
        ? text(formatHumanResult(r))
        : diagnostic("Update check failed: " + r.message),
  },
})

export const updateCommand = command({
  name: "update",
  output,
  handler: async () => {
    const defaultDependencies: UpdateCommandDependencies = {
      readCurrentVersion: readPackageVersion,
      fetchLatestVersion: fetchLatestStableCliVersion,
      detectInstallation: detectCliInstallation,
      runUpdate: runGlobalUpdate,
    }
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

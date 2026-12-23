import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parsePackageSelection, prepareVersionPackages } from "./version-packages-plan.mjs"

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const [canaryInput = "", stableInput = ""] = process.argv.slice(2)
    const canaryPackages = parsePackageSelection(canaryInput, "Canary selection")
    const stablePackages = parsePackageSelection(stableInput, "Stable selection")
    const plan = prepareVersionPackages({ cwd: process.cwd(), canaryPackages, stablePackages })
    process.stdout.write(
      `Prepared canary [${plan.canaryPackages.join(", ")}] and stable [${plan.stablePackages.join(", ")}].\n`,
    )
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}

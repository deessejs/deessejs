import { relative } from "node:path"
import pc from "picocolors"
import type { PackageManagerInfo } from "../../utils/detect-pm.js"
import { getInstallCommand } from "../../utils/detect-pm.js"

export function nextSteps(
  dir: string,
  pm: PackageManagerInfo | null,
  needsInstall: boolean
) {
  const nextDir = relative(process.cwd(), dir) || "."
  return [
    pc.bold("Next steps"),
    pc.dim(`  cd ${nextDir}`),
    ...(!pm
      ? [pc.dim("  Install dependencies, then run the dev script.")]
      : [
          ...(needsInstall ? [pc.dim("  " + getInstallCommand(pm))] : []),
          pc.dim(`  ${pm.pm} run dev`),
        ]),
  ].join("\n")
}

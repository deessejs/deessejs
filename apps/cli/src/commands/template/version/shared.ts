import { CliError } from "../../../errors/index.js"
import { printError } from "../../../output/index.js"
import { bumpLocalTemplateVersion } from "../../../utils/template-version.js"

export async function runVersionBump(
  release: "major" | "minor" | "patch"
): Promise<void> {
  try {
    const result = await bumpLocalTemplateVersion(process.cwd(), release)
    console.log(
      `Updated deesse-template.json: ${result.previousVersion} -> ${result.version}`
    )
  } catch (error) {
    const cliError =
      error instanceof CliError
        ? error
        : new CliError(
            "template_invalid",
            "the local template version could not be updated",
            error instanceof Error ? error.message : String(error),
            error instanceof Error ? error : undefined
          )
    printError(cliError)
    process.exitCode = cliError.exitCode()
  }
}

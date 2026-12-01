import { CliError } from "../../../errors/index.js"
import { success } from "../../../output/lifecycle.js"
import { bumpLocalTemplateVersion } from "../../../utils/template-version.js"

export async function executeTemplateVersionBump(
  release: "major" | "minor" | "patch"
) {
  try {
    const result = await bumpLocalTemplateVersion(process.cwd(), release)
    return success(result)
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
    throw cliError
  }
}

export const executeTemplateVersionMajor = () =>
  executeTemplateVersionBump("major")
export const executeTemplateVersionMinor = () =>
  executeTemplateVersionBump("minor")
export const executeTemplateVersionPatch = () =>
  executeTemplateVersionBump("patch")

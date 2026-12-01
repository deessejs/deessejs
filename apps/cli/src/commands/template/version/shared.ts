import { CliError } from "../../../errors/index.js"
import {
  textOnly,
  commandOutput,
  success,
  text,
  json,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { bumpLocalTemplateVersion } from "../../../utils/template-version.js"

export async function runVersionBump(release: "major" | "minor" | "patch") {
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

export const versionOutput = textOnly(
  commandOutput<OutcomeOf<typeof runVersionBump>>({
    success: {
      json,
      text: (r) =>
        text(
          `Updated deesse-template.json: ${r.previousVersion} -> ${r.version}`
        ),
    },
  })
)

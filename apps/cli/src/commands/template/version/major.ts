import { command } from "../../../lib/command.js"
import type { ExecuteTemplateVersion } from "../template.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  textOnly,
  type OutcomeOf,
} from "../../../output/lifecycle.js"
import { CliError } from "../../../errors/index.js"
import { bumpLocalTemplateVersion } from "../../../utils/template-version.js"

const output = textOnly(
  commandOutput<OutcomeOf<ExecuteTemplateVersion>>({
    success: {
      json,
      text: (r) =>
        text(`Updated deesse-template.json: ${r.previousVersion} -> ${r.version}`),
    },
  })
)

export const templateVersionMajorCommand = command({
  name: "major",
  output,
  handler: async () => {
    try {
      const result = await bumpLocalTemplateVersion(process.cwd(), "major")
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
  },
}).description("Bump the local template version by one major release")

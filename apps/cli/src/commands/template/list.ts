import { command } from "../../lib/command.js"
import { executeTemplateList } from "./list.action.js"
import {
  commandOutput,
  json,
  text,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatTemplatesTable } from "../../output/table.js"
import pc from "picocolors"
const output = commandOutput<OutcomeOf<typeof executeTemplateList>>({
  start: "Fetching templates...",
  success: {
    json: ({ templates }) => json({ templates }),
    text: ({ templates, category }) =>
      text(
        (category ? pc.dim(`Category: ${category}\n`) : "") +
          formatTemplatesTable(templates) +
          "\n" +
          pc.dim(
            `${templates.length} template${templates.length === 1 ? "" : "s"}.${category ? "" : " Use --category <name> to filter, --json for scripting."}`
          )
      ),
  },
})

export const listCommand = command("list", executeTemplateList, output)
  .description("List available templates")
  .option("--category <name>", "filter to a single category")
  .option("--refresh", "Bypass and refresh the local catalog cache")

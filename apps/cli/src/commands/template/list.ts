import { command } from "../../lib/command.js"
import type { ExecuteTemplateList } from "./template.types.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { formatTemplatesTable } from "../../output/table.js"
import pc from "picocolors"
import { fetchTemplates } from "../../api/index.js"

const output = commandOutput<OutcomeOf<ExecuteTemplateList>>({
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

export const listCommand = command({
  name: "list",
  output,
  handler: async (_: unknown, options: { category?: string; refresh?: boolean }) => {
    const all = await fetchTemplates({
      useLocalCache: true,
      ...(options.refresh ? { refresh: true } : {}),
    })
    return success({
      templates: options.category
        ? all.filter((template) => template.category === options.category)
        : all,
      category: options.category,
    })
  },
})
  .description("List available templates")
  .option("--category <name>", "filter to a single category")
  .option("--refresh", "Bypass and refresh the local catalog cache")

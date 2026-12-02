import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "../../output/lifecycle.js"
import { formatTemplatesTable } from "../../output/table.js"
import pc from "picocolors"
import { fetchTemplates, type TemplateSummary } from "../../api/index.js"

const output = commandOutput<
  Outcome<{
    templates: TemplateSummary[]
    category: string | undefined
  }>
>({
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
  handler: async (
    _context: Invocation,
    options: { category?: string; refresh?: boolean }
  ) => {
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

import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type OutcomeOf,
} from "../../output/lifecycle.js"
import { fetchTemplates } from "../../api/index.js"
import { formatTemplatesTable } from "../../output/table.js"
import pc from "picocolors"
async function run(
  _: unknown,
  options: { category?: string; refresh?: boolean }
) {
  const all = await fetchTemplates({
    useLocalCache: true,
    ...(options.refresh ? { refresh: true } : {}),
  })
  return success({
    templates: options.category
      ? all.filter((t) => t.category === options.category)
      : all,
    category: options.category,
  })
}
const output = commandOutput<OutcomeOf<typeof run>>({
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

export const listCommand = command("list", run, output)
  .description("List available templates")
  .option("--category <name>", "filter to a single category")
  .option("--refresh", "Bypass and refresh the local catalog cache")

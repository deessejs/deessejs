import { success } from "../../output/lifecycle.js"
import { fetchTemplates } from "../../api/index.js"

export async function executeTemplateList(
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

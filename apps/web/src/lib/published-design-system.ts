import { API_BASE_PATH } from "@workspace/api/base-path"
import { GIT_DESIGN_SYSTEM_ENTRIES, type GitDesignSystemEntry } from "@workspace/content/registry"
import { apiBaseUrl } from "@/lib/preview-urls"

export type PublishedDesignSystemItem = Omit<GitDesignSystemEntry, "registryItem"> & {
  title: string
  description: string
  files: GitDesignSystemEntry["registryItem"]["files"]
  categories: string[]
  previewImageUrl: string | null
  installable: boolean
  category: string
  installUrl: string
}

// The components read `category` and `installUrl` from the item instead of
// importing this module, which keeps `fetch` out of the render layer.
function withDerivedFields<
  T extends {
    kind: "component" | "section"
    name: string
    version: number
    categories: string[]
  },
>(item: T) {
  return {
    ...item,
    category: getDesignSystemCategory(item),
    installUrl: registryItemUrl(item),
  }
}

export async function getPublishedDesignSystemItems(): Promise<PublishedDesignSystemItem[]> {
  return GIT_DESIGN_SYSTEM_ENTRIES.map((entry) =>
    withDerivedFields({
      ...entry.registryItem,
      ...entry,
      name: entry.slug,
      type: entry.registryItem.type,
      title: entry.metadata.title,
      description: entry.metadata.description,
      categories: [entry.metadata.category, ...entry.metadata.tags],
      previewImageUrl: null,
      installable: entry.registryItem.files.length > 0,
    })
  )
}

export async function getPublishedDesignSystemItem(
  kind: "component" | "section",
  slug: string
) {
  const items = await getPublishedDesignSystemItems()
  const item = items.find((candidate) => candidate.name === slug && candidate.kind === kind)
  if (item) return item

  // Keep old published item URLs reachable while the public published-history
  // export is unavailable. This reads only the existing public item endpoint.
  const path = kind === "component" ? "components" : "sections"
  const response = await fetch(new URL(`${API_BASE_PATH}/r/${path}/${slug}.json`, apiBaseUrl), {
    cache: "no-store",
  })
  if (!response.ok) return undefined
  const registryItem = await response.json()
  if (typeof registryItem !== "object" || registryItem === null || !("files" in registryItem))
    return undefined
  const categories = "categories" in registryItem && Array.isArray(registryItem.categories)
    ? registryItem.categories.filter((value: unknown): value is string => typeof value === "string")
    : []
  const category = categories[0] ?? "other"
  return withDerivedFields({
    ...registryItem,
    kind,
    slug,
    name: slug,
    type: kind === "component" ? "registry:ui" as const : "registry:block" as const,
    version: 0,
    metadata: {
      title: "title" in registryItem && typeof registryItem.title === "string" ? registryItem.title : slug,
      description: "description" in registryItem && typeof registryItem.description === "string" ? registryItem.description : "",
      category,
      tags: categories.slice(1),
      sortOrder: 0,
    },
    categories,
    files: registryItem.files,
    previewPath: null,
    previewImageUrl: null,
    installable: true,
    contentDigest: "",
  })
}

export function getDesignSystemCategory(item: { categories: string[] }) {
  return (
    item.categories[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ?? "other"
  )
}

export function registryItemUrl(item: {
  kind: "component" | "section"
  name: string
  version: number
}) {
  const path = item.kind === "component" ? "components" : "sections"
  if (item.version === 0) {
    return new URL(`${API_BASE_PATH}/r/${path}/${item.name}.json`, apiBaseUrl).toString()
  }
  return new URL(
    `${API_BASE_PATH}/r/versions/${path}/${item.name}/${item.version}.json`,
    apiBaseUrl
  ).toString()
}

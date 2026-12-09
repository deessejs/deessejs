import { API_BASE_PATH } from "@workspace/api/base-path"
import { PublishedDesignSystemEntryV1 } from "@workspace/contracts/v1"
import { apiBaseUrl } from "./preview-urls"

export async function getPublishedDesignSystemItems() {
  const response = await fetch(
    new URL(`${API_BASE_PATH}/r/design-system.json`, apiBaseUrl),
    { cache: "no-store" }
  )
  if (!response.ok)
    throw new Error(
      `Could not load the published design-system catalogue (${response.status}).`
    )
  const payload: unknown = await response.json()
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("items" in payload) ||
    !Array.isArray(payload.items)
  ) {
    throw new Error(
      "The published design-system catalogue response is invalid."
    )
  }
  return payload.items.map((value) => {
    const entry = PublishedDesignSystemEntryV1.parse(value)
    return {
      ...entry.registryItem,
      ...entry,
      name: entry.slug,
      type: entry.kind === "component" ? "registry:ui" as const : "registry:block" as const,
      title: entry.metadata.title,
      description: entry.metadata.description,
      categories: [entry.metadata.category, ...entry.metadata.tags],
      previewImageUrl: entry.previewPath ? new URL(entry.previewPath, apiBaseUrl).toString() : null,
      installable: entry.registryItem.files.length > 0,
    }
  })
}

export async function getPublishedDesignSystemItem(
  kind: "component" | "section",
  slug: string
) {
  const items = await getPublishedDesignSystemItems()
  const type = kind === "component" ? "registry:ui" : "registry:block"
  return items.find((item) => item.name === slug && item.type === type)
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
  type: "registry:ui" | "registry:block"
  name: string
}) {
  const path = item.type === "registry:ui" ? "components" : "sections"
  return new URL(
    `${API_BASE_PATH}/r/${path}/${item.name}.json`,
    apiBaseUrl
  ).toString()
}

import type { CommunityTemplateV1, TemplateV1 } from "@workspace/contracts/v1"

export type CatalogTemplate = TemplateV1 | CommunityTemplateV1

/** Apply the catalogue's live search while preserving the incoming order. */
export function searchTemplates(
  templates: ReadonlyArray<CatalogTemplate>,
  query: string
): CatalogTemplate[] {
  const normalized = query.trim().toLowerCase()
  if (normalized.length === 0) return [...templates]

  return templates.filter((template) =>
    [template.name, template.description, ...template.labels]
      .join(" ")
      .toLowerCase()
      .includes(normalized)
  )
}

/** Return the first usable preview or template image URL. */
export function getTemplateImageUrl(
  template: CatalogTemplate
): string | undefined {
  const previewImageUrl =
    "previewImageUrl" in template ? template.previewImageUrl : undefined

  return [previewImageUrl, template.image].find(
    (url): url is string => typeof url === "string" && url.trim().length > 0
  )
}

/** Keep catalog order while separating cards with usable images. */
export function splitTemplatesByImage(
  templates: ReadonlyArray<CatalogTemplate>
): { withImage: CatalogTemplate[]; withoutImage: CatalogTemplate[] } {
  const withImage: CatalogTemplate[] = []
  const withoutImage: CatalogTemplate[] = []

  for (const template of templates) {
    if (getTemplateImageUrl(template)) {
      withImage.push(template)
    } else {
      withoutImage.push(template)
    }
  }

  return { withImage, withoutImage }
}

export function isCommunityTemplate(
  template: CatalogTemplate
): template is CommunityTemplateV1 {
  return "community" in template && template.community
}

export function templateDetailHref(template: CatalogTemplate): string {
  if (isCommunityTemplate(template)) {
    return `/templates/community/${encodeURIComponent(template.organizationSlug)}/${encodeURIComponent(template.templateSlug)}`
  }
  return `/templates/${encodeURIComponent(template.slug)}`
}

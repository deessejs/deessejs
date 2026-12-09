export function isManagedDraftDeletionCandidate(template: {
  sourceType: "github" | "managed"
  access?: "free" | "paid"
  installable: boolean
  imageUrl?: string | null | undefined
  previewImageUrl?: string | null | undefined
  currentlyPublished?: boolean
  publication?: unknown | null
  canonicalUrl?: string | null
  hasPublicationHistory?: boolean
}) {
  return [
    template.sourceType === "managed",
    template.access !== "paid",
    !template.installable,
    !template.imageUrl,
    !template.previewImageUrl,
    !template.currentlyPublished,
    template.publication == null,
    template.canonicalUrl == null,
    !template.hasPublicationHistory,
  ].every(Boolean)
}

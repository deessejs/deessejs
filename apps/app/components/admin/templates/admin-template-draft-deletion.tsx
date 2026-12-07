"use client"

import { Button } from "@workspace/ui/components/button"
import { Trash2Icon } from "lucide-react"
import type { AdminTemplate } from "./admin-template-types"

export function AdminTemplateDeleteDraftButton({
  template,
  onDelete,
}: {
  template: AdminTemplate
  onDelete: (template: AdminTemplate) => void
}) {
  const canDelete = [
    template.sourceType === "managed",
    template.access === "free",
    !template.installable,
    !template.imageUrl,
    !template.previewImageUrl,
    !template.canonicalUrl,
    !template.hasPublicationHistory,
  ].every(Boolean)

  if (!canDelete) return null

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      onClick={() => onDelete(template)}
    >
      <Trash2Icon aria-hidden />
      Delete draft
    </Button>
  )
}

"use client"

import { Button } from "@workspace/ui/components/button"
import { Trash2Icon } from "lucide-react"
import type { AdminTemplate } from "@/components/admin/templates/admin-template-types"
import { isManagedDraftDeletionCandidate } from "@/components/templates/template-deletion-policy"

export function AdminTemplateDeleteDraftButton({
  template,
  onDelete,
}: {
  template: AdminTemplate
  onDelete: (template: AdminTemplate) => void
}) {
  const canDelete = isManagedDraftDeletionCandidate(template)

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      onClick={() => onDelete(template)}
    >
      <Trash2Icon aria-hidden />
      {canDelete ? "Delete draft" : "Delete template"}
    </Button>
  )
}

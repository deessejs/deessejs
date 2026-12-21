"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"

export function OrganizationTemplateUnpublishDialog({
  template,
  error,
  submitting,
  onOpenChange,
  onSubmit,
}: {
  template: OrganizationTemplate | null
  error: string | null
  submitting: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: () => void
}) {
  return (
    <Dialog open={template !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unpublish template?</DialogTitle>
          <DialogDescription>
            {template
              ? `${template.name} will be removed from the community catalog. Its organization template and review history stay intact, and you can request publication again later.`
              : "Remove this template from the community catalog."}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting || !template}
            onClick={onSubmit}
          >
            {submitting ? "Unpublishing…" : "Unpublish template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import type { OrganizationTemplate } from "./template-table-model.js"

export function UnpublishTemplateDialog({
  open,
  onOpenChange,
  template,
  actionError,
  submitting,
  onCancel,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: OrganizationTemplate | null
  actionError: string | null
  submitting: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unpublish template?</DialogTitle>
          <DialogDescription>
            {template
              ? `${template.name} will be removed from the community catalog. Its organization template and review history stay intact, and you can request publication again later.`
              : "Remove this template from the community catalog."}
          </DialogDescription>
        </DialogHeader>
        {actionError ? (
          <p className="text-sm text-destructive" role="alert">
            {actionError}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting || !template}
            onClick={onConfirm}
          >
            {submitting ? "Unpublishing…" : "Unpublish template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

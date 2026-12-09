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

export function ConfirmManagedDraftDeletionDialog({
  open,
  onOpenChange,
  templateName,
  submitting,
  error,
  mode = "draft",
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateName: string | null
  submitting: boolean
  error: string | null
  mode?: "draft" | "archive"
  onConfirm: () => void | Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "archive" ? "Delete template?" : "Permanently delete draft?"}
          </DialogTitle>
          <DialogDescription>
            {mode === "archive"
              ? `${templateName ?? "This template"} will be hidden from your dashboard and future catalog listings and installs. Existing downloads and projects are unaffected. Publication history and stored release artifacts are retained, and this slug stays reserved. This cannot be undone in the dashboard.`
              : templateName
                ? `${templateName} will be permanently deleted. Only managed drafts without publication history, releases, images, uploads, repository snapshots, or other stored references can be deleted.`
                : "Permanently delete this eligible managed draft."}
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
            disabled={submitting || !templateName}
            onClick={() => void onConfirm()}
          >
            {submitting
              ? "Deleting…"
              : mode === "archive"
                ? "Delete template"
                : "Delete permanently"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

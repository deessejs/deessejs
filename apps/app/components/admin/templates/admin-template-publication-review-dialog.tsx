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
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { AdminTemplatePublicationDetails } from "@/components/admin/templates/admin-template-publication-details"
import type {
  PublicationDecision,
  TemplatePublicationSubmission,
} from "@/components/admin/templates/admin-template-publication-types"

export function AdminTemplatePublicationReviewDialog({
  selected,
  decision,
  reason,
  failure,
  busy,
  onReasonChange,
  onOpenChange,
  onSubmit,
}: {
  selected: TemplatePublicationSubmission | null
  decision: PublicationDecision
  reason: string
  failure: string | null
  busy: boolean
  onReasonChange: (reason: string) => void
  onOpenChange: (open: boolean) => void
  onSubmit: () => void
}) {
  return (
    <Dialog open={selected !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {decision === "approve" ? "Approve publication" : "Reject request"}
          </DialogTitle>
          <DialogDescription>
            {decision === "approve"
              ? "Approval publishes this frozen revision. Future repository changes will require another review."
              : "Give the organization a clear reason for this decision."}
          </DialogDescription>
        </DialogHeader>
        {selected ? (
          <AdminTemplatePublicationDetails submission={selected} />
        ) : null}
        {decision === "reject" ? (
          <div className="grid gap-2">
            <Label htmlFor="publication-rejection-reason">Reason</Label>
            <Textarea
              id="publication-rejection-reason"
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              maxLength={1000}
              placeholder="Explain what needs to change before this template can be published."
            />
          </div>
        ) : null}
        {failure ? (
          <p className="text-sm text-destructive" role="alert">
            {failure}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={decision === "reject" ? "destructive" : "default"}
            onClick={onSubmit}
            disabled={busy || (decision === "reject" && !reason.trim())}
          >
            {decision === "approve" ? "Approve and publish" : "Reject request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

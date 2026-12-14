"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
import { CheckIcon, XIcon } from "lucide-react"
import { AdminTemplatePublicationReviewDialog } from "@/components/admin/templates/admin-template-publication-review-dialog"
import type {
  PublicationDecision,
  TemplatePublicationSubmission,
} from "@/components/admin/templates/admin-template-publication-types"

export function AdminTemplatePublicationReviewActions({
  submission,
}: {
  submission: TemplatePublicationSubmission
}) {
  const router = useRouter()
  const [decision, setDecision] = useState<PublicationDecision>("approve")
  const [reason, setReason] = useState("")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  function openReview(nextDecision: PublicationDecision) {
    setDecision(nextDecision)
    setReason("")
    setFailure(null)
    setOpen(true)
  }

  async function decide() {
    if (busy) return
    setFailure(null)
    setBusy(true)
    try {
      if (decision === "approve") {
        await client.rpc.admin.templates.publications.approve({
          publicationId: submission.id,
        })
      } else {
        await client.rpc.admin.templates.publications.reject({
          publicationId: submission.id,
          reason: reason.trim(),
        })
      }
      setOpen(false)
      router.refresh()
    } catch (error) {
      setFailure(
        error instanceof ORPCError &&
          error.code === "TEMPLATE_SUBMISSION_NOT_PENDING"
          ? "Another administrator already reviewed this request. Refresh the queue."
          : "The decision could not be saved. Refresh the queue and try again."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => openReview("approve")}>
          <CheckIcon aria-hidden />
          Review
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => openReview("reject")}
        >
          <XIcon aria-hidden />
          Reject
        </Button>
      </div>
      <AdminTemplatePublicationReviewDialog
        selected={open ? submission : null}
        decision={decision}
        reason={reason}
        failure={failure}
        busy={busy}
        onReasonChange={setReason}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(false)
        }}
        onSubmit={() => void decide()}
      />
    </>
  )
}

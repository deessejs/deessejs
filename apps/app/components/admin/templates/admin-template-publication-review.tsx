"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { client } from "@/lib/client"
import { AdminTemplatePublicationReviewDialog } from "./admin-template-publication-review-dialog"
import type {
  PublicationDecision,
  TemplatePublicationSubmission,
} from "./admin-template-publication-types"

export type AdminTemplatePublicationReviewActions = {
  openReview: (
    submission: TemplatePublicationSubmission,
    decision: PublicationDecision
  ) => void
}
export const AdminTemplatePublicationReviewContext =
  createContext<AdminTemplatePublicationReviewActions | null>(null)

export function AdminTemplatePublicationReviewProvider({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const [selected, setSelected] =
    useState<TemplatePublicationSubmission | null>(null)
  const [decision, setDecision] = useState<PublicationDecision>("approve")
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const openReview = useCallback(
    (
      submission: TemplatePublicationSubmission,
      nextDecision: PublicationDecision
    ) => {
      setSelected(submission)
      setDecision(nextDecision)
      setReason("")
      setFailure(null)
    },
    []
  )
  const contextValue = useMemo(() => ({ openReview }), [openReview])

  function closeReview(open: boolean) {
    if (!open && !busy) {
      setSelected(null)
      setReason("")
      setFailure(null)
    }
  }

  async function decide() {
    if (!selected || busy) return
    setFailure(null)
    setBusy(true)
    try {
      if (decision === "approve") {
        await client.rpc.admin.templates.publications.approve({
          publicationId: selected.id,
        })
      } else {
        await client.rpc.admin.templates.publications.reject({
          publicationId: selected.id,
          reason: reason.trim(),
        })
      }
      setSelected(null)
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
    <AdminTemplatePublicationReviewContext.Provider value={contextValue}>
      {children}
      <AdminTemplatePublicationReviewDialog
        selected={selected}
        decision={decision}
        reason={reason}
        failure={failure}
        busy={busy}
        onReasonChange={setReason}
        onOpenChange={closeReview}
        onSubmit={() => void decide()}
      />
    </AdminTemplatePublicationReviewContext.Provider>
  )
}

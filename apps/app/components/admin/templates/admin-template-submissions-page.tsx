"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ORPCError } from "@orpc/client"
import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"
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

import type { Submission } from "./admin-template-submission-types.js"
import { SubmissionRow, SubmissionReviewDetails } from "./admin-template-submission-rows.js"

type Decision = "approve" | "reject"

export function AdminTemplateSubmissionsPage({
  submissions,
}: {
  submissions: Submission[]
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<Submission | null>(null)
  const [decision, setDecision] = useState<Decision>("approve")
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  function openReview(submission: Submission, nextDecision: Decision) {
    setSelected(submission)
    setDecision(nextDecision)
    setReason("")
    setFailure(null)
  }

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
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Publication requests
        </h1>
        <p className="text-sm text-muted-foreground">
          Review the exact repository revision and presentation that will be
          published in the community catalog.
        </p>
      </header>

      {submissions.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No requests to review</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            New organization template requests will appear here.
          </p>
        </section>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full caption-bottom text-sm">
            <caption className="sr-only">
              Pending community publications
            </caption>
            <thead className="border-b bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="h-11 px-4 font-medium">
                  Template
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Source revision
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  License
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Submitted
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Review
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {submissions.map((submission) => (
                <SubmissionRow
                  key={submission.id}
                  submission={submission}
                  onApprove={() => openReview(submission, "approve")}
                  onReject={() => openReview(submission, "reject")}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={selected !== null} onOpenChange={closeReview}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {decision === "approve"
                ? "Approve publication"
                : "Reject request"}
            </DialogTitle>
            <DialogDescription>
              {decision === "approve"
                ? "Approval publishes this frozen revision. Future repository changes will require another review."
                : "Give the organization a clear reason for this decision."}
            </DialogDescription>
          </DialogHeader>
          {selected ? <SubmissionReviewDetails submission={selected} /> : null}
          {decision === "reject" ? (
            <div className="grid gap-2">
              <Label htmlFor="publication-rejection-reason">Reason</Label>
              <Textarea
                id="publication-rejection-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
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
              onClick={() => closeReview(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={decision === "reject" ? "destructive" : "default"}
              onClick={() => void decide()}
              disabled={busy || (decision === "reject" && !reason.trim())}
            >
              {decision === "approve"
                ? "Approve and publish"
                : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

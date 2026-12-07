"use client"

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"

type ReviewContextValue = {
  reason: string
  setReason: (value: string) => void
  error: string
  decide: (id: string, approve: boolean) => Promise<void>
}

const ReviewContext = createContext<ReviewContextValue | null>(null)

export function AdminBlockSubmissionReviewProvider({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")

  const decide = useCallback(
    async (id: string, approve: boolean) => {
      setError("")
      try {
        if (approve) {
          await client.rpc.admin.templates.blockPublications.approve({
            publicationId: id,
            reason: reason || null,
          })
        } else {
          await client.rpc.admin.templates.blockPublications.reject({
            publicationId: id,
            reason,
          })
        }
        router.refresh()
      } catch {
        setError("Review decision failed. Refresh and retry.")
      }
    },
    [reason, router]
  )
  const contextValue = useMemo(
    () => ({ reason, setReason, error, decide }),
    [decide, error, reason]
  )

  return (
    <ReviewContext.Provider value={contextValue}>
      {children}
    </ReviewContext.Provider>
  )
}

export function AdminBlockSubmissionFeedback() {
  const value = useContext(ReviewContext)
  if (!value) {
    throw new Error("AdminBlockSubmissionFeedback requires its review provider")
  }
  const { error } = value
  return error ? <p role="alert">{error}</p> : null
}

export function AdminBlockSubmissionActions({
  submissionId,
}: {
  submissionId: string
}) {
  const value = useContext(ReviewContext)
  if (!value) {
    throw new Error("AdminBlockSubmissionActions requires its review provider")
  }
  const { reason, setReason, decide } = value

  return (
    <>
      <Textarea
        placeholder="Review note or rejection reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="flex gap-2">
        <Button onClick={() => void decide(submissionId, true)}>Approve</Button>
        <Button
          variant="destructive"
          disabled={!reason.trim()}
          onClick={() => void decide(submissionId, false)}
        >
          Reject
        </Button>
      </div>
    </>
  )
}

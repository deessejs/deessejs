"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"

type BlockSubmission = {
  id: string
  name: string
  organizationSlug: string | null
  slug: string
  category: string
  repositoryUrl: string
  sourceCommit: string
}

export function AdminBlockSubmissionReview({
  submissions,
}: {
  submissions: BlockSubmission[]
}) {
  const router = useRouter()
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")

  async function decide(id: string, approve: boolean) {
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
  }

  return (
    <>
      {error ? <p role="alert">{error}</p> : null}
      <div className="flex flex-col gap-6">
        {submissions.map((item) => (
          <section
            key={item.id}
            className="flex flex-col gap-3 rounded-lg border p-4"
          >
            <h3 className="text-xl font-semibold">{item.name}</h3>
            <p>
              {item.organizationSlug ?? "Official"}/{item.slug} ·{" "}
              {item.category}
            </p>
            <Link
              href={`${item.repositoryUrl}/tree/${item.sourceCommit}`}
              target="_blank"
              rel="noreferrer"
            >
              Review pinned source {item.sourceCommit.slice(0, 7)}
            </Link>
            <Textarea
              placeholder="Review note or rejection reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <div className="flex gap-2">
              <Button onClick={() => void decide(item.id, true)}>
                Approve
              </Button>
              <Button
                variant="destructive"
                disabled={!reason.trim()}
                onClick={() => void decide(item.id, false)}
              >
                Reject
              </Button>
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

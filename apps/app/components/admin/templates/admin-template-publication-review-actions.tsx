"use client"

import { useContext } from "react"
import { Button } from "@workspace/ui/components/button"
import { CheckIcon, XIcon } from "lucide-react"
import { AdminTemplatePublicationReviewContext } from "./admin-template-publication-review"
import type { TemplatePublicationSubmission } from "./admin-template-publication-types"

export function AdminTemplatePublicationReviewActions({
  submission,
}: {
  submission: TemplatePublicationSubmission
}) {
  const context = useContext(AdminTemplatePublicationReviewContext)
  if (!context) {
    throw new Error(
      "AdminTemplatePublicationReviewActions requires its review provider"
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        onClick={() => context.openReview(submission, "approve")}
      >
        <CheckIcon aria-hidden />
        Review
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => context.openReview(submission, "reject")}
      >
        <XIcon aria-hidden />
        Reject
      </Button>
    </div>
  )
}

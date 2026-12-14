import Link from "next/link"
import Image from "next/image"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { CheckIcon, ExternalLinkIcon, XIcon } from "lucide-react"
import type { Submission } from "@/components/admin/templates/admin-template-submission-types"

const submittedAtFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })

export function SubmissionRow({
  submission,
  onApprove,
  onReject,
}: {
  submission: Submission
  onApprove: () => void
  onReject: () => void
}) {
  return (
    <tr>
      <td className="max-w-xs px-4 py-3">
        <p className="font-medium">{submission.name}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          @{submission.organizationSlug}/{submission.slug}
        </p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {submission.organizationName} · {submission.category}
        </p>
      </td>
      <td className="px-4 py-3">
        <Link
          className="inline-flex items-center gap-1 font-mono text-xs underline-offset-4 hover:underline"
          href={`${submission.canonicalUrl}/tree/${submission.sourceCommit}`}
          target="_blank"
          rel="noreferrer"
        >
          {submission.sourceCommit.slice(0, 12)}
          <ExternalLinkIcon className="size-3" aria-hidden />
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">
          {submission.owner}/{submission.repo}
        </p>
      </td>
      <td className="px-4 py-3">
        <Badge variant="outline">{submission.license}</Badge>
        <p className="mt-1 text-xs text-muted-foreground">Rights confirmed</p>
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
        {submittedAtFormatter.format(new Date(submission.submittedAt))}
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onApprove}>
            <CheckIcon aria-hidden />
            Review
          </Button>
          <Button size="sm" variant="outline" onClick={onReject}>
            <XIcon aria-hidden />
            Reject
          </Button>
        </div>
      </td>
    </tr>
  )
}

export function SubmissionReviewDetails({ submission }: { submission: Submission }) {
  return (
    <dl className="grid gap-3 rounded-md border p-4 text-sm sm:grid-cols-2">
      {submission.imageUrl ? (
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">
            Submitted presentation image
          </dt>
          <dd className="mt-2">
            <Image
              src={submission.imageUrl}
              alt={`${submission.name} submitted presentation`}
              width={800}
              height={600}
              unoptimized
              className="max-h-64 w-auto rounded-md border object-contain"
            />
          </dd>
        </div>
      ) : null}
      <div className="sm:col-span-2">
        <dt className="text-muted-foreground">Description</dt>
        <dd className="mt-1 whitespace-pre-wrap">{submission.description}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Category</dt>
        <dd className="mt-1 capitalize">{submission.category}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Labels</dt>
        <dd className="mt-1">{submission.labels.join(", ") || "None"}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">GitHub repository</dt>
        <dd className="mt-1">
          <Link
            className="underline-offset-4 hover:underline"
            href={submission.canonicalUrl}
            target="_blank"
            rel="noreferrer"
          >
            {submission.repositoryName}
          </Link>
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Install address</dt>
        <dd className="mt-1 font-mono">
          @{submission.organizationSlug}/{submission.slug}
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-muted-foreground">Reviewed source</dt>
        <dd className="mt-1 font-mono text-xs break-all">
          {submission.sourceCommit}
        </dd>
      </div>
    </dl>
  )
}

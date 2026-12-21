"use client"

import Link from "next/link"
import Image from "next/image"
import type { TemplatePublicationSubmission } from "@/components/admin/templates/admin-template-publication-types"

export function AdminTemplatePublicationDetails({
  submission,
}: {
  submission: TemplatePublicationSubmission
}) {
  return (
    <dl className="grid gap-3 rounded-md border p-4 text-sm sm:grid-cols-2">
      {submission.imageUrl ? (
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">Submitted presentation image</dt>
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
        <dd className="mt-1 break-all font-mono text-xs">
          {submission.sourceCommit}
        </dd>
      </div>
    </dl>
  )
}

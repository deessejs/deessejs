import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import {
  AdminTemplatePublicationReviewProvider,
} from "@/components/admin/templates/admin-template-publication-review"
import { AdminTemplatePublicationReviewActions } from "@/components/admin/templates/admin-template-publication-review-actions"
import { Badge } from "@workspace/ui/components/badge"
import Link from "next/link"
import { ExternalLinkIcon } from "lucide-react"

const submittedAtFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.publications.list()
  const { submissions } = result

  return (
    <AdminTemplatePublicationReviewProvider>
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

        <section aria-labelledby="pending-publications-heading">
          <h2 id="pending-publications-heading" className="sr-only">
            Pending community publications
          </h2>
          {submissions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
              <h3 className="text-lg font-semibold">No requests to review</h3>
              <p className="max-w-md text-sm text-muted-foreground">
                New organization template requests will appear here.
              </p>
            </div>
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
                    <tr key={submission.id}>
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
                        <p className="mt-1 text-xs text-muted-foreground">
                          Rights confirmed
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {submittedAtFormatter.format(
                          new Date(submission.submittedAt)
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <AdminTemplatePublicationReviewActions
                          submission={submission}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminTemplatePublicationReviewProvider>
  )
}

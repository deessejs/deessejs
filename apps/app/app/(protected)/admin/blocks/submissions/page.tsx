import Link from "next/link"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import {
  AdminBlockSubmissionActions,
  AdminBlockSubmissionFeedback,
  AdminBlockSubmissionReviewProvider,
} from "@/components/admin/blocks/admin-block-submission-review"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.blockPublications.list()

  return (
    <AdminBlockSubmissionReviewProvider>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
        <header>
          <h1 className="text-3xl font-bold">Block submissions</h1>
        </header>
        <AdminBlockSubmissionFeedback />
        <section aria-labelledby="pending-block-submissions-heading">
          <h2 id="pending-block-submissions-heading" className="sr-only">
            Submissions waiting for review
          </h2>
          {result.submissions.length === 0 ? (
            <p>No block submissions are waiting for review.</p>
          ) : (
            <div className="flex flex-col gap-6">
              {result.submissions.map((item) => (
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
                  <AdminBlockSubmissionActions submissionId={item.id} />
                </section>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminBlockSubmissionReviewProvider>
  )
}

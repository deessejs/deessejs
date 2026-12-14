import { orpc } from "@/lib/orpc"
import { AdminBlockSubmissionReview } from "@/app/(protected)/admin/[[...adminPath]]/screens/admin-block-submission-review"

export default async function BlockSubmissionsScreen() {
  const result = await orpc.admin.templates.blockPublications.list()

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-3xl font-bold">Block submissions</h1>
      </header>
      <section aria-labelledby="pending-block-submissions-heading">
        <h2 id="pending-block-submissions-heading" className="sr-only">
          Submissions waiting for review
        </h2>
        {result.submissions.length === 0 ? (
          <p>No block submissions are waiting for review.</p>
        ) : (
          <AdminBlockSubmissionReview submissions={result.submissions} />
        )}
      </section>
    </div>
  )
}

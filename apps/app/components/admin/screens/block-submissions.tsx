import type { ReactNode } from "react"

export function AdminBlockSubmissionsScreen({
  hasSubmissions,
  review,
}: {
  hasSubmissions: boolean
  review: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-3xl font-bold">Block submissions</h1>
      </header>
      <section aria-labelledby="pending-block-submissions-heading">
        <h2 id="pending-block-submissions-heading" className="sr-only">
          Submissions waiting for review
        </h2>
        {hasSubmissions ? (
          review
        ) : (
          <p>No block submissions are waiting for review.</p>
        )}
      </section>
    </div>
  )
}

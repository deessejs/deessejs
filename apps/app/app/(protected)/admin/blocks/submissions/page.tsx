import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { AdminBlockSubmissionsPage } from "@/components/admin/blocks/admin-block-submissions-page"
export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.templates.blockPublications.list()
  return (
    <section aria-labelledby="block-submissions-heading">
      <AdminBlockSubmissionsPage
        submissions={result.submissions}
        heading={
          <h1
            id="block-submissions-heading"
            className="text-3xl font-bold"
          >
            Block submissions
          </h1>
        }
      />
    </section>
  )
}

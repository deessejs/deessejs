import { AdminPlaybookSignupsPage } from "@/components/admin/playbook-signups-page"
import { requireAdmin } from "@/lib/admin-auth"

export default async function Page() {
  await requireAdmin()
  return <AdminPlaybookSignupsPage />
}

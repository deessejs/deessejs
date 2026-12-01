import { AdminProjectInquiriesPage } from "@/components/admin/project-inquiries/admin-project-inquiries-page"
import { requireAdmin } from "@/lib/admin-auth"

export default async function ProjectInquiriesRoute() {
  await requireAdmin()
  return <AdminProjectInquiriesPage />
}

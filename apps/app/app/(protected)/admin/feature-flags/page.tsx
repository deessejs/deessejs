import { requireAdmin } from "@/lib/admin-auth"
import { FeatureFlagsPage } from "@/components/admin/feature-flags-page"

export default async function AdminFeatureFlagsPage() {
  await requireAdmin()
  return <FeatureFlagsPage />
}

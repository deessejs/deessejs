import { AdminPage } from "deesse/plugins/admin/next"

import { AdminLayout } from "@/components/admin/admin-layout"
import { adminPages } from "@/lib/admin-pages"
import { getServerSession } from "@/lib/admin-auth"

export default async function Page({
  params,
}: {
  params: Promise<{ adminPath?: string[] }>
}) {
  const { adminPath = [] } = await params
  const path = adminPath.join("/")

  return (
    <AdminPage
      pages={adminPages}
      getSession={getServerSession}
      isAdmin={(user) => user.role === "admin"}
      path={path}
      signInPath={`/login?redirect=${encodeURIComponent("/admin/home")}`}
      forbidden="not-found"
      renderLayout={({ children }) => <AdminLayout>{children}</AdminLayout>}
    />
  )
}

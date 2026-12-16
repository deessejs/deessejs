import { cookies } from "next/headers"
import { AdminPage } from "deesse/plugins/admin/next"

import { AdminLayout } from "@/components/admin/admin-layout"
import { AccountNavUserClient } from "@/app/(protected)/client"
import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/lib/sidebar"
import { adminPages } from "@/lib/admin-pages"
import { getServerSession, isAdministrator } from "@/lib/admin-auth"

export default async function Page({
  params,
}: {
  params: Promise<{ adminPath?: string[] }>
}) {
  const { adminPath = [] } = await params
  const path = adminPath.join("/")
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get(SIDEBAR_COOKIE_NAME)?.value !== "false"

  return (
    <AdminPage
      pages={adminPages}
      getSession={getServerSession}
      isAdmin={isAdministrator}
      path={path}
      signInPath={`/login?redirect=${encodeURIComponent("/admin/home")}`}
      forbidden="not-found"
      renderLayout={({ children }) => (
        <AdminLayout
          defaultOpen={defaultOpen}
          account={<AccountNavUserClient />}
        >
          {children}
        </AdminLayout>
      )}
    />
  )
}

import { client } from "@/lib/client"
import { createRouter } from "@workspace/api/router"
import { SidebarShell } from "@/components/sidebar-shell"

export default async function Page() {
  const router = createRouter()
  const items = await client.rpc.projects.list()
  return <SidebarShell key={String(router) + String(items)} />
}

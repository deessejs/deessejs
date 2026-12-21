import { ManagedDatabasesPilotClient } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/managed-databases-pilot/client"

export default async function Page({
  params,
}: {
  params: Promise<{ project_id: string }>
}) {
  const { project_id: projectId } = await params
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">
          Managed databases pilot
        </h1>
        <p className="text-sm text-muted-foreground">
          An isolated eligibility demo. It does not read or change Neon
          resources.
        </p>
      </header>
      <ManagedDatabasesPilotClient projectId={projectId} />
    </div>
  )
}

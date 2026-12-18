import { readWorkspaceProject } from "@/lib/workspace-project"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { ProjectEnvironmentVariablesSection } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/environment-variables/client"
import { workspaceProjectSettingsPath } from "@/lib/workspace-paths"

export default async function ProjectEnvironmentVariablesPage({
  params,
}: {
  params: Promise<{ organization_slug: string; project_id: string }>
}) {
  const { organization_slug, project_id } = await params
  const { project } = await readWorkspaceProject(organization_slug, project_id)
  const ready = project.hosting?.state === "ready"

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {project.repositoryFullName}
        </p>
        <h1 className="text-3xl font-bold tracking-tight">
          Environment variables
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Manage variables for this project’s Preview and Production
          deployments. Values are stored by Vercel and are never shown here.
        </p>
      </header>

      {ready ? (
        <ProjectEnvironmentVariablesSection ready />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Hosting is not active</CardTitle>
            <CardDescription>
              Environment variables are available after managed hosting is set
              up for this project.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>
              Open project settings to review hosting availability and
              activation.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link
                href={workspaceProjectSettingsPath(
                  organization_slug,
                  project_id
                )}
              >
                Open project settings
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </main>
  )
}

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import type { ProjectConfigInspectionQuery } from "@/components/organizations/projects/github-project-config-types"
import { ProjectConfigInspectionState } from "@/components/organizations/projects/github-project-config-inspection"

export function GitHubProjectConfigReview({
  repositoryName,
  isPrivate,
  query,
  onRetry,
  onImport,
  importPending,
  importError,
  hostingConfigured,
}: {
  repositoryName: string | null
  isPrivate: boolean
  query: ProjectConfigInspectionQuery
  onRetry: () => void
  onImport: (hosting: boolean) => void
  importPending: boolean
  importError: string | null
  hostingConfigured: boolean
}) {
  if (!repositoryName) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review Configuration</CardTitle>
        <CardDescription>
          Inspecting the root deesse.json in {repositoryName} at its default
          branch. The file is read at a pinned commit and its raw contents stay
          on the server.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ProjectConfigInspectionState
          query={query}
          onRetry={onRetry}
          isPrivate={isPrivate}
          onImport={onImport}
          importPending={importPending}
          importError={importError}
          hostingConfigured={hostingConfigured}
        />
      </CardContent>
    </Card>
  )
}

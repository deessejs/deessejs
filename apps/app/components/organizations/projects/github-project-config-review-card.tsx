import type { UseQueryResult } from "@tanstack/react-query"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import type { ProjectConfigInspectionQuery } from "./github-project-config-types.js"
import { ProjectConfigInspectionState } from "./github-project-config-inspection.js"

export function GitHubProjectConfigReview({
  repositoryName,
  isPrivate,
  query,
  onRetry,
  onImport,
  importPending,
  importError,
}: {
  repositoryName: string | null
  isPrivate: boolean
  query: ProjectConfigInspectionQuery
  onRetry: () => void
  onImport: () => void
  importPending: boolean
  importError: string | null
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
        />
      </CardContent>
    </Card>
  )
}

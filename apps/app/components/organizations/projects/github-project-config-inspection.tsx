import { Button } from "@workspace/ui/components/button"
import type { ProjectConfigInspection, ProjectConfigInspectionQuery } from "@/components/organizations/projects/github-project-config-types"
import { ValidConfigurationResult, InvalidConfigurationResult, ConfigurationMessage } from "@/components/organizations/projects/github-project-config-results"

export function ProjectConfigInspectionState({
  query,
  onRetry,
  isPrivate,
  onImport,
  importPending,
  importError,
  hostingConfigured,
}: {
  query: ProjectConfigInspectionQuery
  onRetry: () => void
  isPrivate: boolean
  onImport: (hosting: boolean) => void
  importPending: boolean
  importError: string | null
  hostingConfigured: boolean
}) {
  if (query.isPending) {
    return (
      <p
        className="rounded-lg border px-4 py-6 text-sm text-muted-foreground"
        aria-live="polite"
      >
        Reading and validating deesse.json…
      </p>
    )
  }

  if (query.isError) {
    return (
      <div
        className="flex flex-col items-start gap-3 rounded-lg border border-destructive/30 p-4"
        role="alert"
      >
        <p className="text-sm text-destructive">{query.error.message}</p>
        <Button variant="outline" onClick={onRetry}>
          Retry inspection
        </Button>
      </div>
    )
  }

  if (!query.data) return null
  return (
    <ProjectConfigInspectionResult
      result={query.data}
      isPrivate={isPrivate}
      onImport={onImport}
      importPending={importPending}
      importError={importError}
      hostingConfigured={hostingConfigured}
      onRetry={onRetry}
    />
  )
}

export function ProjectConfigInspectionResult({
  result,
  isPrivate,
  onImport,
  importPending,
  importError,
  hostingConfigured,
  onRetry,
}: {
  result: ProjectConfigInspection
  isPrivate: boolean
  onImport: (hosting: boolean) => void
  importPending: boolean
  importError: string | null
  hostingConfigured: boolean
  onRetry: () => void
}) {
  switch (result.configuration.status) {
    case "valid":
      return (
        <ValidConfigurationResult
          result={result}
          isPrivate={isPrivate}
          onImport={onImport}
          importPending={importPending}
          importError={importError}
          hostingConfigured={hostingConfigured}
          onRetry={onRetry}
        />
      )
    case "invalid":
      return (
        <InvalidConfigurationResult
          diagnostics={result.configuration.diagnostics}
          commitSha={result.commitSha}
        />
      )
    case "invalid_json":
      return (
        <ConfigurationMessage
          title="Invalid JSON"
          description="The root deesse.json is not valid JSON."
          commitSha={result.commitSha}
          role="alert"
        />
      )
    case "missing":
      return (
        <ConfigurationMessage
          title="Configuration file not found"
          description="No deesse.json was found at the repository root on its default branch."
          commitSha={result.commitSha}
          role="status"
        />
      )
    case "too_large":
      return (
        <ConfigurationMessage
          title="Configuration file is too large"
          description="The root deesse.json exceeds the 64 KiB inspection limit."
          commitSha={result.commitSha}
          role="alert"
        />
      )
    case "no_default_branch":
      return (
        <ConfigurationMessage
          title="No default branch"
          description="GitHub has not set a default branch for this repository yet."
          commitSha={null}
          role="status"
        />
      )
  }
}

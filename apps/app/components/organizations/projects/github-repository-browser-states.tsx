import Link from "next/link"
import type { Dispatch, SetStateAction } from "react"
import { Button } from "@workspace/ui/components/button"
import { RowsSkeleton } from "@/components/loading/page-skeleton"
import type { GitHubRepository, RepositoryQuery } from "@/components/organizations/projects/github-repository-browser-types"
import { RepositoryResults } from "@/components/organizations/projects/github-repository-browser-results"

export function ImportSteps({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  const steps = [
    { label: "Choose Repository", number: 1 },
    { label: "Review Configuration", number: 2 },
    { label: "Confirm Import", number: 3 },
  ]

  return (
    <ol className="grid gap-3 sm:grid-cols-3" aria-label="Project import steps">
      {steps.map((step) => {
        const isCurrentStep = step.number === currentStep
        return (
          <li
            key={step.number}
            aria-current={isCurrentStep ? "step" : undefined}
            className={
              isCurrentStep
                ? "flex items-center gap-3 rounded-lg border border-primary bg-primary/5 p-4"
                : "flex items-center gap-3 rounded-lg border p-4 text-muted-foreground"
            }
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-medium">
              {step.number}
            </span>
            <span className="text-sm font-medium">{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function RepositoryQueryState({
  query,
  page,
  onPageChange,
  selectedRepository,
  onSelectRepository,
  settingsPath,
}: {
  query: RepositoryQuery
  page: number
  onPageChange: Dispatch<SetStateAction<number>>
  selectedRepository: GitHubRepository | null
  onSelectRepository: (repository: GitHubRepository) => void
  settingsPath: string
}) {
  if (query.isPending) {
    return <RepositoryLoadingState />
  }

  if (query.isError) {
    return (
      <RepositoryErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        settingsPath={settingsPath}
      />
    )
  }

  return (
    <RepositoryResults
      pageData={query.data}
      page={page}
      onPageChange={onPageChange}
      selectedRepository={selectedRepository}
      onSelectRepository={onSelectRepository}
    />
  )
}

function RepositoryLoadingState() {
  return <RowsSkeleton label="Loading repositories from GitHub" count={5} />
}

function RepositoryErrorState({
  error,
  onRetry,
  settingsPath,
}: {
  error: Error
  onRetry: () => void
  settingsPath: string
}) {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 px-4 py-8 text-center"
      role="alert"
    >
      <p className="text-sm text-destructive">{error.message}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={onRetry}>
          Retry
        </Button>
        <Button variant="ghost" asChild>
          <Link href={settingsPath}>Manage GitHub connection</Link>
        </Button>
      </div>
    </div>
  )
}

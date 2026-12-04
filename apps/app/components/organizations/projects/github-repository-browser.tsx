"use client"

import Link from "next/link"
import { client } from "@/lib/client"
import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import { useRouter } from "next/navigation"
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { CheckIcon, ExternalLinkIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { RowsSkeleton } from "@/components/loading/page-skeleton"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { GitHubProjectConfigReview } from "@/components/organizations/projects/github-project-config-review"
import { organizationProjectsQueryKey } from "@/lib/github-projects-query"
import { workspaceProjectsPath } from "@/lib/workspace-paths"
import { useOrganization } from "@/hooks/workspace/use-organization"

type GitHubRepositoryPage = Awaited<
  ReturnType<(typeof client.rpc)["githubApp"]["repositories"]["list"]>
>

type GitHubRepository = GitHubRepositoryPage["repositories"][number]
type RepositorySelection = { repository: GitHubRepository; page: number }
type RepositoryQuery = UseQueryResult<GitHubRepositoryPage, Error>

function githubRepositoriesQueryOptions(
  organizationSlug: string,
  page: number
) {
  return queryOptions({
    queryKey: ["github-app", "repositories", organizationSlug, page],
    queryFn: () =>
      client.rpc.githubApp.repositories.list({
        slug: organizationSlug,
        page,
      }),
    retry: false,
  })
}

function githubRepositoryConfigQueryOptions(
  organizationSlug: string,
  selection: RepositorySelection | null
) {
  const repositoryId = selection?.repository.id ?? null
  const page = selection?.page ?? null

  return queryOptions({
    queryKey: [
      "github-app",
      "project-config",
      organizationSlug,
      repositoryId,
      page,
    ],
    queryFn: () => {
      if (repositoryId === null || page === null) {
        throw new Error("Select a repository first.")
      }
      return client.rpc.githubApp.repositories.inspectConfiguration({
        slug: organizationSlug,
        repositoryId,
        page,
      })
    },
    enabled: repositoryId !== null && page !== null,
    retry: false,
  })
}

export function GitHubRepositoryBrowser({
  installationAccount,
  settingsPath,
}: {
  installationAccount: string
  settingsPath: string
}) {
  const { slug: organizationSlug } = useOrganization()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<RepositorySelection | null>(null)
  const repositories = useQuery(
    githubRepositoriesQueryOptions(organizationSlug, page)
  )
  const configuration = useQuery(
    githubRepositoryConfigQueryOptions(organizationSlug, selection)
  )
  const importProject = useMutation({
    mutationFn: () => {
      const inspection = configuration.data
      if (
        !selection ||
        !inspection ||
        inspection.configuration.status !== "valid" ||
        !inspection.commitSha
      ) {
        throw new Error(
          "Review a valid project configuration before importing."
        )
      }
      return client.rpc.githubApp.repositories.import({
        slug: organizationSlug,
        repositoryId: selection.repository.id,
        page: selection.page,
        expectedCommitSha: inspection.commitSha,
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: organizationProjectsQueryKey(organizationSlug),
      })
      router.push(workspaceProjectsPath(organizationSlug))
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <ImportSteps
        currentStep={
          configuration.data?.configuration.status === "valid"
            ? 3
            : selection
              ? 2
              : 1
        }
      />
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>Choose a GitHub Repository</CardTitle>
              <CardDescription>
                These repositories are available to your GitHub account through
                the connected installation.
              </CardDescription>
            </div>
            <Badge variant="secondary">
              Connected to {installationAccount}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RepositoryQueryState
            query={repositories}
            page={page}
            onPageChange={setPage}
            selectedRepository={selection?.repository ?? null}
            onSelectRepository={(repository) => {
              importProject.reset()
              setSelection({ repository, page })
            }}
            settingsPath={settingsPath}
          />
        </CardContent>
      </Card>
      <GitHubProjectConfigReview
        repositoryName={selection?.repository.fullName ?? null}
        isPrivate={selection?.repository.isPrivate ?? false}
        query={configuration}
        onRetry={() => {
          importProject.reset()
          void configuration.refetch()
        }}
        onImport={() => importProject.mutate()}
        importPending={importProject.isPending}
        importError={importProject.error?.message ?? null}
      />
    </div>
  )
}

function ImportSteps({ currentStep }: { currentStep: 1 | 2 | 3 }) {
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

function RepositoryQueryState({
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

function RepositoryResults({
  pageData,
  page,
  onPageChange,
  selectedRepository,
  onSelectRepository,
}: {
  pageData: GitHubRepositoryPage
  page: number
  onPageChange: Dispatch<SetStateAction<number>>
  selectedRepository: GitHubRepository | null
  onSelectRepository: (repository: GitHubRepository) => void
}) {
  if (pageData.repositories.length === 0) {
    return <RepositoryEmptyState />
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {pageData.repositories.map((repository) => (
          <RepositoryListItem
            key={repository.id}
            repository={repository}
            isSelected={selectedRepository?.id === repository.id}
            onSelect={onSelectRepository}
          />
        ))}
      </ul>
      <SelectedRepositoryMessage repository={selectedRepository} />
      <RepositoryPagination
        pageData={pageData}
        page={page}
        onPageChange={onPageChange}
      />
    </>
  )
}

function RepositoryEmptyState() {
  return (
    <p className="rounded-lg border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
      No repositories are available to this GitHub account through the connected
      installation.
    </p>
  )
}

function RepositoryListItem({
  repository,
  isSelected,
  onSelect,
}: {
  repository: GitHubRepository
  isSelected: boolean
  onSelect: (repository: GitHubRepository) => void
}) {
  return (
    <li>
      <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <Link
            className="flex w-fit max-w-full items-center gap-2 font-medium underline-offset-4 hover:underline"
            href={repository.htmlUrl}
            target="_blank"
            rel="noreferrer"
          >
            <span className="truncate">{repository.fullName}</span>
            <ExternalLinkIcon className="size-4 shrink-0" aria-hidden />
          </Link>
          {repository.description ? (
            <p className="text-sm text-muted-foreground">
              {repository.description}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">
              {repository.isPrivate ? "Private" : "Public"}
            </Badge>
            <span>
              Default branch:{" "}
              {repository.defaultBranch ? (
                <code className="rounded bg-muted px-1 py-0.5 text-foreground">
                  {repository.defaultBranch}
                </code>
              ) : (
                <span>No default branch</span>
              )}
            </span>
          </div>
        </div>
        <Button
          className="shrink-0"
          variant={isSelected ? "secondary" : "outline"}
          aria-pressed={isSelected}
          onClick={() => onSelect(repository)}
        >
          {isSelected ? <CheckIcon aria-hidden /> : null}
          {isSelected ? "Selected" : "Select"}
        </Button>
      </div>
    </li>
  )
}

function SelectedRepositoryMessage({
  repository,
}: {
  repository: GitHubRepository | null
}) {
  if (!repository) return null

  return (
    <p
      className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm"
      role="status"
    >
      <span className="font-medium">{repository.fullName}</span> is selected.
      Its configuration appears below.
    </p>
  )
}

function RepositoryPagination({
  pageData,
  page,
  onPageChange,
}: {
  pageData: GitHubRepositoryPage
  page: number
  onPageChange: Dispatch<SetStateAction<number>>
}) {
  if (pageData.totalCount <= pageData.perPage) {
    return (
      <p className="text-sm text-muted-foreground">
        {pageData.totalCount.toLocaleString("en-US")}{" "}
        {pageData.totalCount === 1 ? "repository" : "repositories"}
      </p>
    )
  }

  const firstRepositoryNumber = (page - 1) * pageData.perPage + 1
  const lastRepositoryNumber = Math.min(
    page * pageData.perPage,
    pageData.totalCount
  )

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
      aria-label="Repository pagination"
    >
      <p className="text-sm text-muted-foreground">
        Showing {firstRepositoryNumber}–{lastRepositoryNumber} of{" "}
        {pageData.totalCount.toLocaleString("en-US")} repositories
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={page * pageData.perPage >= pageData.totalCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  )
}

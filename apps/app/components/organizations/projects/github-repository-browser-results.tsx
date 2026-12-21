import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { CheckIcon, ExternalLinkIcon } from "lucide-react"
import type { Dispatch, SetStateAction } from "react"
import type { GitHubRepository, GitHubRepositoryPage } from "@/components/organizations/projects/github-repository-browser-types"

export function RepositoryResults({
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

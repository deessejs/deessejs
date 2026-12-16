import { client } from "@/lib/client"
import { queryOptions } from "@tanstack/react-query"
import type { RepositorySelection } from "@/components/organizations/projects/github-repository-browser-types"

export function githubRepositoriesQueryOptions(
  organizationSlug: string,
  page: number
) {
  return queryOptions({
    queryKey: ["github-app", "repositories", organizationSlug, page],
    queryFn: () =>
      client.rpc.githubApp.repositories.list({ slug: organizationSlug, page }),
    retry: false,
  })
}

export function githubRepositoryConfigQueryOptions(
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

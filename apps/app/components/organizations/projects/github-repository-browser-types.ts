import type { UseQueryResult } from "@tanstack/react-query"
import type { client } from "@/lib/client"

export type GitHubRepositoryPage = Awaited<
  ReturnType<(typeof client.rpc)["githubApp"]["repositories"]["list"]>
>

export type GitHubRepository = GitHubRepositoryPage["repositories"][number]
export type RepositorySelection = { repository: GitHubRepository; page: number }
export type RepositoryQuery = UseQueryResult<GitHubRepositoryPage, Error>

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { organizationProjectsQueryKey } from "@/lib/github-projects-query"
import { workspaceProjectsPath } from "@/lib/workspace-paths"
import type { RepositorySelection } from "@/components/organizations/projects/github-repository-browser-types"
import {
  githubRepositoriesQueryOptions,
  githubRepositoryConfigQueryOptions,
} from "@/hooks/projects/github-repository-browser-queries"

export function useGitHubRepositoryBrowser(organizationSlug: string) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<RepositorySelection | null>(null)
  const [hostingMessage, setHostingMessage] = useState<string | null>(null)
  const [hostedProjectId, setHostedProjectId] = useState<string | null>(null)
  const repositories = useQuery(
    githubRepositoriesQueryOptions(organizationSlug, page)
  )
  const configuration = useQuery(
    githubRepositoryConfigQueryOptions(organizationSlug, selection)
  )
  const importProject = useMutation({
    mutationFn: (hosting: boolean) => {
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
        ...(hosting ? { hosting: true } : {}),
      })
    },
    onSuccess: async (result, hosting) => {
      const hostingState = "hostingState" in result ? result.hostingState : null
      if (hosting && hostingState === "ready") {
        setHostingMessage(null)
        setHostedProjectId(
          "vercelProjectId" in result ? (result.vercelProjectId ?? null) : null
        )
        await queryClient.invalidateQueries({
          queryKey: organizationProjectsQueryKey(organizationSlug),
        })
        return
      }
      if (hosting) {
        setHostedProjectId(null)
        setHostingMessage(
          hostingState === "needs_reconciliation"
            ? "Hosting needs reconciliation. No Vercel project was attached. Contact support before retrying."
            : "The project was imported, but hosting is not ready. Retry hosting from this import flow."
        )
        await queryClient.invalidateQueries({
          queryKey: organizationProjectsQueryKey(organizationSlug),
        })
        return
      }
      setHostingMessage(null)
      setHostedProjectId(null)
      await queryClient.invalidateQueries({
        queryKey: organizationProjectsQueryKey(organizationSlug),
      })
      router.push(workspaceProjectsPath(organizationSlug))
    },
  })

  function selectRepository(repository: RepositorySelection["repository"]) {
    importProject.reset()
    setHostingMessage(null)
    setHostedProjectId(null)
    setSelection({ repository, page })
  }

  function retryConfiguration() {
    importProject.reset()
    void configuration.refetch().then(() => undefined)
  }

  return {
    page,
    setPage,
    selection,
    repositories,
    configuration,
    importProject,
    hostingMessage,
    hostedProjectId,
    selectRepository,
    retryConfiguration,
  }
}

export type GitHubRepositoryBrowserState = ReturnType<
  typeof useGitHubRepositoryBrowser
>

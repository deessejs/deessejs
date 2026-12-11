"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query"

import { Badge } from "@workspace/ui/components/badge"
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

import type { RepositorySelection } from "./github-repository-browser-types"
import { ImportSteps, RepositoryQueryState } from "./github-repository-browser-states"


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
  hostingConfigured,
}: {
  installationAccount: string
  settingsPath: string
  hostingConfigured: boolean
}) {
  const { slug: organizationSlug } = useOrganization()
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
      if (hosting && result.hostingState === "ready") {
        setHostingMessage(null)
        setHostedProjectId(result.vercelProjectId ?? null)
        await queryClient.invalidateQueries({
          queryKey: organizationProjectsQueryKey(organizationSlug),
        })
        return
      }
      if (hosting && result.hostingState !== "ready") {
        setHostedProjectId(null)
        setHostingMessage(
          result.hostingState === "needs_reconciliation"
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
              setHostingMessage(null)
              setHostedProjectId(null)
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
        onImport={(hosting) => importProject.mutate(hosting)}
        importPending={importProject.isPending}
        importError={hostingMessage ?? importProject.error?.message ?? null}
        hostingConfigured={hostingConfigured}
      />
      {hostedProjectId ? (
        <p className="rounded-md border p-4 text-sm" role="status">
          Hosting is ready. Vercel project <code>{hostedProjectId}</code> is
          linked to this Deesse project.
        </p>
      ) : null}
    </div>
  )
}

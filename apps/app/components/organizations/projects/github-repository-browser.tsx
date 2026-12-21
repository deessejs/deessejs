"use client"

import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import type { GitHubRepositoryBrowserState } from "@/hooks/projects/use-github-repository-browser"
import { GitHubProjectConfigReview } from "@/components/organizations/projects/github-project-config-review"
import { HostedProjectReady } from "@/components/organizations/projects/hosted-project-ready"

import {
  ImportSteps,
  RepositoryQueryState,
} from "@/components/organizations/projects/github-repository-browser-states"

export function GitHubRepositoryBrowser({
  installationAccount,
  settingsPath,
  hostingConfigured,
  view,
}: {
  installationAccount: string
  settingsPath: string
  hostingConfigured: boolean
  view: GitHubRepositoryBrowserState
}) {
  const { page, selection, configuration, importProject } = view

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
            query={view.repositories}
            page={page}
            onPageChange={view.setPage}
            selectedRepository={selection?.repository ?? null}
            onSelectRepository={view.selectRepository}
            settingsPath={settingsPath}
          />
        </CardContent>
      </Card>
      <GitHubProjectConfigReview
        repositoryName={selection?.repository.fullName ?? null}
        isPrivate={selection?.repository.isPrivate ?? false}
        query={configuration}
        onRetry={view.retryConfiguration}
        onImport={(hosting) => importProject.mutate(hosting)}
        importPending={importProject.isPending}
        importError={
          view.hostingMessage ?? importProject.error?.message ?? null
        }
        hostingConfigured={hostingConfigured}
      />
      {view.hostedProjectId ? (
        <HostedProjectReady projectId={view.hostedProjectId} />
      ) : null}
    </div>
  )
}

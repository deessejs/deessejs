"use client"

import { useOrganization } from "@/hooks/workspace/use-organization"
import { useGitHubRepositoryBrowser } from "@/hooks/projects/use-github-repository-browser"
import { GitHubRepositoryBrowser } from "@/components/organizations/projects/github-repository-browser.tsx"

export function GitHubRepositoryBrowserClient({
  installationAccount,
  settingsPath,
  hostingConfigured,
}: {
  installationAccount: string
  settingsPath: string
  hostingConfigured: boolean
}) {
  const { slug } = useOrganization()
  const view = useGitHubRepositoryBrowser(slug)
  return (
    <GitHubRepositoryBrowser
      installationAccount={installationAccount}
      settingsPath={settingsPath}
      hostingConfigured={hostingConfigured}
      view={view}
    />
  )
}

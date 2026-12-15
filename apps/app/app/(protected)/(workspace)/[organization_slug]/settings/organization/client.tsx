"use client"

import { useRouter } from "next/navigation"
import { API_BASE_PATH } from "@workspace/api/base-path"
import { client } from "@/lib/client"
import { useOrganizationAvatar } from "@/hooks/organizations/use-organization-avatar"
import { OrganizationProfile } from "@/components/organizations/settings/organization/organization-profile.tsx"
import {
  GitHubAppIntegration,
  type GitHubAppStatus,
} from "@/components/organizations/settings/organization/github-app-integration.tsx"

type OrganizationProfileInput = {
  id: string
  slug: string
  name: string
  logo: string | null
  role: string
}

export function OrganizationProfileClient({
  organization,
}: {
  organization: OrganizationProfileInput
}) {
  const router = useRouter()
  const avatar = useOrganizationAvatar(organization.slug)

  async function saveProfile(values: { name: string; logo: string | null }) {
    const { error } = await client.auth.organization.update({
      organizationId: organization.id,
      data: values,
    })
    if (error) {
      throw new Error(error.message ?? "Could not update organization")
    }
    router.refresh()
  }

  return (
    <OrganizationProfile
      organization={organization}
      uploadedAvatarUrl={avatar.uploadedImageUrl}
      onSave={saveProfile}
      onUploadAvatar={avatar.uploadAvatar}
      onRemoveAvatar={avatar.removeAvatar}
    />
  )
}

function startGitHubAppFlow(path: string, slug: string) {
  const url = new URL(`${API_BASE_PATH}${path}`, window.location.origin)
  url.searchParams.set("slug", slug)
  window.location.assign(url.toString())
}

export function GitHubAppIntegrationClient({
  slug,
  status,
  result,
}: {
  slug: string
  status: GitHubAppStatus
  result: string | undefined
}) {
  const router = useRouter()

  async function disconnect() {
    await client.rpc.githubApp.disconnect({ slug })
    router.refresh()
  }

  return (
    <GitHubAppIntegration
      status={status}
      result={result}
      onConnect={() => startGitHubAppFlow("/github-app/oauth/start", slug)}
      onInstall={() => startGitHubAppFlow("/github-app/install/start", slug)}
      onDisconnect={disconnect}
    />
  )
}

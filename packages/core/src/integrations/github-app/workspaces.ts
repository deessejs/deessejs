import {
  findGitHubAppWorkspaceById,
  findGitHubAppWorkspaceBySlug,
  hasGitHubUserConnection,
  upsertGitHubAppInstallation,
} from "@workspace/database/queries/github-app"

export interface GitHubAppWorkspace {
  id: string
  slug: string
  role: string
}

export async function findGitHubAppWorkspaceForMember(input: {
  userId: string
  slug: string
}): Promise<GitHubAppWorkspace | null> {
  return findGitHubAppWorkspaceBySlug(input)
}

export async function findGitHubAppWorkspaceByOrganizationId(input: {
  userId: string
  organizationId: string
}): Promise<GitHubAppWorkspace | null> {
  return findGitHubAppWorkspaceById(input)
}

export async function hasGitHubAccountConnection(
  userId: string
): Promise<boolean> {
  return hasGitHubUserConnection(userId)
}

export async function linkGitHubAppInstallation(input: {
  id: string
  organizationId: string
  installationId: string
  accountId: string
  accountLogin: string
  accountType: string
  linkedByUserId: string
  createdAt: Date
  updatedAt: Date
}): Promise<void> {
  return upsertGitHubAppInstallation(input)
}

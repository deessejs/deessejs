import { findGitHubAppWorkspaceById, findGitHubAppWorkspaceBySlug, findGitHubProject, findLatestGitHubProjectCheck, importGitHubProject, listGitHubProjectChecks, listGitHubProjects, renameGitHubProject } from "@workspace/database/queries/github-app/projects"
import { findGitHubAppInstallation, findGitHubInstallationId, deleteGitHubAppInstallation, upsertGitHubAppInstallation } from "@workspace/database/queries/github-app/installations"
import { findGitHubAccountTokenExpiry, hasGitHubUserConnection } from "@workspace/database/queries/github-app/connections"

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

export async function getGitHubAppInstallation(organizationId: string): Promise<{
  installationId: string
  accountLogin: string
  accountType: string
  createdAt: Date
} | null> {
  return findGitHubAppInstallation(organizationId)
}

export async function getGitHubAccountTokenExpiry(userId: string): Promise<{
  accessTokenExpiresAt: Date | null
  refreshTokenExpiresAt: Date | null
} | undefined> {
  return findGitHubAccountTokenExpiry(userId)
}

export async function getGitHubInstallationId(organizationId: string): Promise<{ installationId: string } | null> {
  return findGitHubInstallationId(organizationId)
}

export async function getGitHubProjects(organizationId: string): Promise<Array<{
  id: string
  displayName: string | null
  repositoryId: string
  repositoryFullName: string
  repositoryUrl: string
  isPrivate: boolean
  defaultBranch: string
  configurationPath: string
}>> {
  return listGitHubProjects(organizationId)
}

export async function getGitHubProjectChecks(projectIds: string[]): Promise<Array<{
  projectId: string
  status: "valid" | "needs_revalidation" | "configuration_invalid" | "access_unavailable" | "check_failed"
  checkedAt: Date
}>> {
  return listGitHubProjectChecks(projectIds)
}

export async function getGitHubProject(input: { projectId: string; organizationId: string }): Promise<{
  id: string
  displayName: string | null
  repositoryFullName: string
  repositoryUrl: string
  isPrivate: boolean
  defaultBranch: string
  configurationPath: string
} | null> {
  return findGitHubProject(input)
}

export async function getLatestGitHubProjectCheck(projectId: string): Promise<{
  status: "valid" | "needs_revalidation" | "configuration_invalid" | "access_unavailable" | "check_failed"
  commitSha: string | null
  formatVersion: number | null
  pathCount: number | null
  aliasCount: number | null
  checkedAt: Date
} | undefined> {
  return findLatestGitHubProjectCheck(projectId)
}

export async function updateGitHubProjectDisplayName(input: { projectId: string; organizationId: string; displayName: string | null }): Promise<{ id: string } | null> {
  return renameGitHubProject(input)
}

export async function createGitHubProject(input: {
  project: {
    id: string
    organizationId: string
    repositoryId: string
    repositoryFullName: string
    repositoryUrl: string
    isPrivate: boolean
    defaultBranch: string
    configurationPath: string
    importedByUserId: string
    importedAt: Date
  }
  check: {
    id: string
    projectId: string
    status: "valid"
    commitSha: string
    formatVersion: number
    pathCount: number
    aliasCount: number
    checkedAt: Date
  }
}): Promise<{ projectId: string; alreadyImported: boolean }> {
  return importGitHubProject(input)
}

export async function disconnectGitHubAppInstallation(organizationId: string): Promise<void> {
  return deleteGitHubAppInstallation(organizationId)
}

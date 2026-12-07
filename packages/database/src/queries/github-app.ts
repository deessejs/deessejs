import { and, asc, desc, eq, inArray } from "drizzle-orm"
import { db } from "../client.js"
import {
  githubProject,
  githubProjectCheck,
  githubAppInstallation,
  githubUserConnection,
} from "../schema/github-app.js"
import { member, organization } from "../schema/index.js"

export async function findGitHubAppWorkspaceBySlug(input: {
  userId: string
  slug: string
}) {
  const [workspace] = await db
    .select({ id: organization.id, slug: organization.slug, role: member.role })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.userId, input.userId), eq(organization.slug, input.slug)))
    .limit(1)
  return workspace ?? null
}

export async function findGitHubAppWorkspaceById(input: {
  userId: string
  organizationId: string
}) {
  const [workspace] = await db
    .select({ id: organization.id, slug: organization.slug, role: member.role })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.userId, input.userId), eq(organization.id, input.organizationId)))
    .limit(1)
  return workspace ?? null
}

export async function hasGitHubUserConnection(userId: string): Promise<boolean> {
  const [connection] = await db
    .select({ id: githubUserConnection.id })
    .from(githubUserConnection)
    .where(eq(githubUserConnection.userId, userId))
    .limit(1)
  return connection !== undefined
}

export async function upsertGitHubAppInstallation(input: {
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
  await db
    .insert(githubAppInstallation)
    .values(input)
    .onConflictDoUpdate({
      target: githubAppInstallation.organizationId,
      set: {
        installationId: input.installationId,
        accountId: input.accountId,
        accountLogin: input.accountLogin,
        accountType: input.accountType,
        linkedByUserId: input.linkedByUserId,
        updatedAt: input.updatedAt,
      },
    })
}

export async function upsertGitHubUserConnection(input: {
  id: string
  userId: string
  githubUserId: string
  githubLogin: string
  insertAccessTokenEncrypted: string
  updateAccessTokenEncrypted: string
  insertRefreshTokenEncrypted: string | null
  updateRefreshTokenEncrypted: string | null
  accessTokenExpiresAt: Date | null
  refreshTokenExpiresAt: Date | null
  now: Date
}): Promise<void> {
  await db
    .insert(githubUserConnection)
    .values({
      id: input.id,
      userId: input.userId,
      githubUserId: input.githubUserId,
      githubLogin: input.githubLogin,
      accessTokenEncrypted: input.insertAccessTokenEncrypted,
      refreshTokenEncrypted: input.insertRefreshTokenEncrypted,
      accessTokenExpiresAt: input.accessTokenExpiresAt,
      refreshTokenExpiresAt: input.refreshTokenExpiresAt,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoUpdate({
      target: githubUserConnection.userId,
      set: {
        githubUserId: input.githubUserId,
        githubLogin: input.githubLogin,
        accessTokenEncrypted: input.updateAccessTokenEncrypted,
        refreshTokenEncrypted: input.updateRefreshTokenEncrypted,
        accessTokenExpiresAt: input.accessTokenExpiresAt,
        refreshTokenExpiresAt: input.refreshTokenExpiresAt,
        updatedAt: input.now,
      },
    })
}

export async function findGitHubUserConnection(userId: string) {
  const [connection] = await db
    .select({
      id: githubUserConnection.id,
      accessTokenEncrypted: githubUserConnection.accessTokenEncrypted,
      refreshTokenEncrypted: githubUserConnection.refreshTokenEncrypted,
      accessTokenExpiresAt: githubUserConnection.accessTokenExpiresAt,
      refreshTokenExpiresAt: githubUserConnection.refreshTokenExpiresAt,
    })
    .from(githubUserConnection)
    .where(eq(githubUserConnection.userId, userId))
    .limit(1)
  return connection
}

export async function updateGitHubUserConnectionTokens(input: {
  id: string
  userId: string
  accessTokenEncrypted: string
  refreshTokenEncrypted: string | null
  accessTokenExpiresAt: Date
  refreshTokenExpiresAt: Date | null
  updatedAt: Date
}): Promise<void> {
  await db
    .update(githubUserConnection)
    .set({
      accessTokenEncrypted: input.accessTokenEncrypted,
      refreshTokenEncrypted: input.refreshTokenEncrypted,
      accessTokenExpiresAt: input.accessTokenExpiresAt,
      refreshTokenExpiresAt: input.refreshTokenExpiresAt,
      updatedAt: input.updatedAt,
    })
    .where(
      and(
        eq(githubUserConnection.id, input.id),
        eq(githubUserConnection.userId, input.userId)
      )
    )
}

export async function findGitHubAppInstallation(organizationId: string) {
  const [row] = await db.select({
    installationId: githubAppInstallation.installationId,
    accountLogin: githubAppInstallation.accountLogin,
    accountType: githubAppInstallation.accountType,
    createdAt: githubAppInstallation.createdAt,
  }).from(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId)).limit(1)
  return row ?? null
}

export async function findGitHubAccountTokenExpiry(userId: string) {
  const [row] = await db.select({
    accessTokenExpiresAt: githubUserConnection.accessTokenExpiresAt,
    refreshTokenExpiresAt: githubUserConnection.refreshTokenExpiresAt,
  }).from(githubUserConnection).where(eq(githubUserConnection.userId, userId)).limit(1)
  return row
}

export async function findGitHubInstallationId(organizationId: string) {
  const [row] = await db.select({ installationId: githubAppInstallation.installationId }).from(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId)).limit(1)
  return row ?? null
}

export async function listGitHubProjects(organizationId: string) {
  return db.select({
    id: githubProject.id,
    displayName: githubProject.displayName,
    repositoryId: githubProject.repositoryId,
    repositoryFullName: githubProject.repositoryFullName,
    repositoryUrl: githubProject.repositoryUrl,
    isPrivate: githubProject.isPrivate,
    defaultBranch: githubProject.defaultBranch,
    configurationPath: githubProject.configurationPath,
  }).from(githubProject).where(eq(githubProject.organizationId, organizationId)).orderBy(asc(githubProject.repositoryFullName))
}

export async function listGitHubProjectChecks(projectIds: string[]) {
  if (projectIds.length === 0) return []
  return db.select({
    projectId: githubProjectCheck.projectId,
    status: githubProjectCheck.status,
    checkedAt: githubProjectCheck.checkedAt,
  }).from(githubProjectCheck).where(inArray(githubProjectCheck.projectId, projectIds)).orderBy(desc(githubProjectCheck.checkedAt))
}

export async function findGitHubProject(input: { projectId: string; organizationId: string }) {
  const [row] = await db.select({
    id: githubProject.id,
    displayName: githubProject.displayName,
    repositoryFullName: githubProject.repositoryFullName,
    repositoryUrl: githubProject.repositoryUrl,
    isPrivate: githubProject.isPrivate,
    defaultBranch: githubProject.defaultBranch,
    configurationPath: githubProject.configurationPath,
  }).from(githubProject).where(and(eq(githubProject.id, input.projectId), eq(githubProject.organizationId, input.organizationId))).limit(1)
  return row ?? null
}

export async function findLatestGitHubProjectCheck(projectId: string) {
  const [row] = await db.select({
    status: githubProjectCheck.status,
    commitSha: githubProjectCheck.commitSha,
    formatVersion: githubProjectCheck.formatVersion,
    pathCount: githubProjectCheck.pathCount,
    aliasCount: githubProjectCheck.aliasCount,
    checkedAt: githubProjectCheck.checkedAt,
  }).from(githubProjectCheck).where(eq(githubProjectCheck.projectId, projectId)).orderBy(desc(githubProjectCheck.checkedAt)).limit(1)
  return row
}

export async function renameGitHubProject(input: { projectId: string; organizationId: string; displayName: string | null }) {
  const [row] = await db.update(githubProject).set({ displayName: input.displayName }).where(and(eq(githubProject.id, input.projectId), eq(githubProject.organizationId, input.organizationId))).returning({ id: githubProject.id })
  return row ?? null
}

export async function importGitHubProject(input: {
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
  return db.transaction(async (tx) => {
    const [createdProject] = await tx.insert(githubProject).values(input.project).onConflictDoNothing().returning({ id: githubProject.id })
    if (!createdProject) {
      const [existingProject] = await tx.select({ id: githubProject.id }).from(githubProject).where(and(
        eq(githubProject.organizationId, input.project.organizationId),
        eq(githubProject.repositoryId, input.project.repositoryId),
        eq(githubProject.configurationPath, input.project.configurationPath)
      )).limit(1)
      return { projectId: existingProject?.id ?? input.project.id, alreadyImported: true }
    }
    await tx.insert(githubProjectCheck).values(input.check)
    return { projectId: input.project.id, alreadyImported: false }
  })
}

export async function deleteGitHubAppInstallation(organizationId: string): Promise<void> {
  await db.delete(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId))
}

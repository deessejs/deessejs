import { and, eq } from "drizzle-orm"
import { db } from "../client.js"
import {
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

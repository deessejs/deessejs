import { and, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { githubUserConnection } from "../../schema/github-app.js"

export async function hasGitHubUserConnection(userId: string): Promise<boolean> {
  const [connection] = await db
    .select({ id: githubUserConnection.id })
    .from(githubUserConnection)
    .where(eq(githubUserConnection.userId, userId))
    .limit(1)
  return connection !== undefined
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

export async function findGitHubAccountTokenExpiry(userId: string) {
  const [row] = await db.select({
    accessTokenExpiresAt: githubUserConnection.accessTokenExpiresAt,
    refreshTokenExpiresAt: githubUserConnection.refreshTokenExpiresAt,
  }).from(githubUserConnection).where(eq(githubUserConnection.userId, userId)).limit(1)
  return row
}

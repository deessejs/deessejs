import { eq } from "drizzle-orm"

import { db } from "../../client.js"

import { githubAppInstallation } from "../../schema/github-app.js"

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

export async function findGitHubAppInstallation(organizationId: string) {
  const [row] = await db.select({
    installationId: githubAppInstallation.installationId,
    accountLogin: githubAppInstallation.accountLogin,
    accountType: githubAppInstallation.accountType,
    createdAt: githubAppInstallation.createdAt,
  }).from(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId)).limit(1)
  return row ?? null
}

export async function findGitHubInstallationId(organizationId: string) {
  const [row] = await db.select({ installationId: githubAppInstallation.installationId }).from(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId)).limit(1)
  return row ?? null
}

export async function deleteGitHubAppInstallation(organizationId: string): Promise<void> {
  await db.delete(githubAppInstallation).where(eq(githubAppInstallation.organizationId, organizationId))
}

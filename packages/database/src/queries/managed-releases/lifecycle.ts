import { targetIdCondition } from "@/internal/managed-releases/target-id-condition.js"
import type { ManagedReleaseUploadRow } from "@/queries/managed-releases/uploads.js"
import { and, desc, eq } from "drizzle-orm"

import { db } from "@/client.js"

import { blockPublications, managedReleaseUploads, managedReleases, templates } from "@/schema/index.js"

export type ManagedReleaseRow = typeof managedReleases.$inferSelect

export async function listManagedReleaseRows(input: {
  organizationId?: string
}) {
  return db.select({
    id: managedReleases.id,
    kind: managedReleases.kind,
    ownerType: managedReleases.ownerType,
    organizationId: managedReleases.organizationId,
    slug: managedReleases.slug,
    version: managedReleases.version,
    digest: managedReleases.digest,
    status: managedReleases.status,
    previewKey: managedReleases.previewKey,
    templateId: managedReleases.templateId,
    blockPublicationId: managedReleases.blockPublicationId,
  }).from(managedReleases).where(and(
    eq(managedReleases.status, "ready"),
    input.organizationId
      ? eq(managedReleases.organizationId, input.organizationId)
      : eq(managedReleases.ownerType, "platform")
  )).orderBy(desc(managedReleases.createdAt))
}

export async function findManagedReleaseById(id: string): Promise<ManagedReleaseRow | null> {
  const [row] = await db.select().from(managedReleases).where(eq(managedReleases.id, id)).limit(1)
  return row ?? null
}

export async function withdrawManagedRelease(input: {
  releaseId: string
  withdrawnAt: Date
}): Promise<{ id: string } | null> {
  const [row] = await db.update(managedReleases).set({ status: "withdrawn", withdrawnAt: input.withdrawnAt }).where(and(eq(managedReleases.id, input.releaseId), eq(managedReleases.status, "ready"))).returning({ id: managedReleases.id })
  return row ?? null
}

export interface ManagedReleaseFinalizationTransaction {
  lockUpload(id: string): Promise<ManagedReleaseUploadRow | null>
  markSealing(id: string, fence: number): Promise<void>
  lockTarget(kind: "template" | "block", targetId: string): Promise<void>
  listVersions(kind: "template" | "block", targetId: string): Promise<string[]>
  markFailed(id: string): Promise<void>
  insertRelease(input: {
    kind: "template" | "block"
    ownerType: "platform" | "organization"
    organizationId: string | null
    templateId: string | null
    blockPublicationId: string | null
    slug: string
    version: string
    archiveKey: string
    digest: string
    descriptorDigest: string
    previewKey: string | null
    archiveSize: number
    publishedBy: string
  }): Promise<Pick<ManagedReleaseRow, "id" | "slug" | "version" | "digest" | "createdAt"> | null>
  markCompleted(id: string): Promise<void>
}

export async function withManagedReleaseFinalizationTransaction<T>(
  work: (transaction: ManagedReleaseFinalizationTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    const transaction: ManagedReleaseFinalizationTransaction = {
      async lockUpload(id) {
        const [row] = await tx.select().from(managedReleaseUploads).where(eq(managedReleaseUploads.id, id)).for("update").limit(1)
        return row ?? null
      },
      async markSealing(id, fence) {
        await tx.update(managedReleaseUploads).set({ state: "sealing", fence }).where(eq(managedReleaseUploads.id, id))
      },
      async lockTarget(kind, targetId) {
        if (kind === "template") {
          await tx.select({ id: templates.id }).from(templates).where(eq(templates.id, targetId)).for("update").limit(1)
        } else {
          await tx.select({ id: blockPublications.id }).from(blockPublications).where(eq(blockPublications.id, targetId)).for("update").limit(1)
        }
      },
      async listVersions(kind, targetId) {
        const rows = await tx.select({ version: managedReleases.version }).from(managedReleases).where(targetIdCondition(kind, targetId))
        return rows.map((row) => row.version)
      },
      async markFailed(id) {
        await tx.update(managedReleaseUploads).set({ state: "failed" }).where(eq(managedReleaseUploads.id, id))
      },
      async insertRelease(input) {
        const [row] = await tx.insert(managedReleases).values(input).returning({ id: managedReleases.id, slug: managedReleases.slug, version: managedReleases.version, digest: managedReleases.digest, createdAt: managedReleases.createdAt })
        return row ?? null
      },
      async markCompleted(id) {
        await tx.update(managedReleaseUploads).set({ state: "completed" }).where(eq(managedReleaseUploads.id, id))
      },
    }
    return work(transaction)
  })
}

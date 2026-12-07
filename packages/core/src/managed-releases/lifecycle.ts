import {
  deleteManagedReleaseUploads,
  listExpiredManagedReleaseUploads,
  listManagedReleaseUploadCleanupCandidates,
  markExpiredManagedReleaseUploads,
} from "@workspace/database/queries/managed-releases"

export type ManagedReleaseStagingStore = {
  deleteObject(key: string): Promise<unknown>
}

/** Marks expired transfers and removes staging objects in bounded, retryable batches. */
export async function cleanupExpiredManagedReleaseUploads(input: {
  limit?: number
  getStagingStore: () => ManagedReleaseStagingStore
}): Promise<{ deleted: number }> {
  const limit = input.limit ?? 50
  const now = new Date()
  const candidates = await listManagedReleaseUploadCleanupCandidates(now, limit)
  if (candidates.length === 0) return { deleted: 0 }
  const candidateIds = candidates.map(({ id }) => id)
  await markExpiredManagedReleaseUploads({ ids: candidateIds, now })
  const expired = await listExpiredManagedReleaseUploads(candidateIds)
  if (expired.length === 0) return { deleted: 0 }
  const staging = input.getStagingStore()
  await Promise.all(expired.map(({ stagedKey }) => staging.deleteObject(stagedKey)))
  await deleteManagedReleaseUploads(expired.map(({ id }) => id))
  return { deleted: expired.length }
}

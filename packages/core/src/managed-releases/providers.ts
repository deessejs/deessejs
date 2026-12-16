import {
  cleanupExpiredManagedReleaseUploads as cleanupExpiredUploads,
} from "@/managed-releases/lifecycle.js"
import { getManagedTemplateReleaseSummaries as getReleaseSummaries } from "@/managed-releases/template-previews.js"
import { getManagedReleaseStorage } from "@/managed-releases/storage.js"

/** Composes release domain operations with the configured storage adapters. */
export function cleanupExpiredManagedReleaseUploads(limit = 50) {
  return cleanupExpiredUploads({
    limit,
    getStagingStore: () => getManagedReleaseStorage().staging,
  })
}

export function getManagedTemplateReleaseSummaries(
  templateIds: string[],
  options: { includePreviews?: boolean } = {}
) {
  return getReleaseSummaries(templateIds, {
    ...options,
    getPreviewStore: () => getManagedReleaseStorage().sealed,
  })
}

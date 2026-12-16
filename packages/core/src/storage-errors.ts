import type { ObjectStorage } from "@workspace/storage"
import { createFailureDescriptor, StorageOperationFailedError } from "./errors/index.js"

const classifyStorageFailure = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation()
  } catch (cause) {
    const error = StorageOperationFailedError({
      failure: createFailureDescriptor({
        id: "storage.operation-failed",
        category: "unavailable",
        safeMessage: "Storage operation failed.",
      }),
      domain: "dependency",
      family: "storage",
      code: "STORAGE_OPERATION_FAILED",
    })
    error.from(cause instanceof Error ? cause : new Error(String(cause)))
    throw error
  }
}

export const classifyStorageOperations = (storage: ObjectStorage): ObjectStorage => ({
  copyObject: (input) => classifyStorageFailure(() => storage.copyObject(input)),
  createDownloadUrl: (input) => classifyStorageFailure(() => storage.createDownloadUrl(input)),
  createUploadUrl: (input) => classifyStorageFailure(() => storage.createUploadUrl(input)),
  deleteObject: (key) => classifyStorageFailure(() => storage.deleteObject(key)),
  getObject: (key) => classifyStorageFailure(() => storage.getObject(key)),
  headObject: (key) => classifyStorageFailure(() => storage.headObject(key)),
  putObject: (input) => classifyStorageFailure(() => storage.putObject(input)),
})

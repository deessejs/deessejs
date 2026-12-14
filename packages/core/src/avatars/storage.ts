import { CoreInternalError } from "../errors/index.js"
import { classifyStorageOperations } from "../storage-errors.js"
import { createR2Storage } from "@workspace/storage"
import { serverEnv } from "@workspace/env/server"

let storage: ReturnType<typeof createR2Storage> | undefined

export function getAvatarStorage() {
  if (storage) return storage

  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_AVATARS_BUCKET,
    R2_ENDPOINT,
    R2_REGION,
  } = serverEnv
  if (
    !R2_ACCOUNT_ID ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_AVATARS_BUCKET
  ) {
    throw new CoreInternalError("Avatar object storage is not configured.")
  }

  storage = classifyStorageOperations(createR2Storage({
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    bucket: R2_AVATARS_BUCKET,
    ...(R2_ENDPOINT ? { endpoint: R2_ENDPOINT } : {}),
    ...(R2_REGION ? { region: R2_REGION } : {}),
  }))
  return storage
}

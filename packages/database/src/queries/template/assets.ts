import { db } from "../../client.js"

import { storageObjects } from "../../schema/index.js"

export async function insertReadyTemplatePreview(input: {
  id: string
  objectKey: string
  byteSize: number
  verifiedAt: Date
}): Promise<void> {
  await db.insert(storageObjects).values({
    id: input.id,
    objectKey: input.objectKey,
    state: "ready",
    contentType: "image/webp",
    byteSize: input.byteSize,
    verifiedAt: input.verifiedAt,
  })
}

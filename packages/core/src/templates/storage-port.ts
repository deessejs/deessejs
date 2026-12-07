export interface TemplateImageStorage {
  createUploadUrl(input: {
    key: string
    contentType?: string
    expiresInSeconds?: number
  }): Promise<string>
  deleteObject(key: string): Promise<void>
  getObject(key: string): Promise<{
    body: AsyncIterable<Buffer | Uint8Array | string> | undefined
    contentLength?: number
    contentType?: string
  }>
  headObject(key: string): Promise<{
    contentLength?: number
    contentType?: string
  }>
  putObject(input: {
    key: string
    body: Uint8Array
    contentLength?: number
    contentType?: string
    ifNoneMatch?: "*"
  }): Promise<void>
}

export type TemplateImageStorageProvider =
  | TemplateImageStorage
  | (() => TemplateImageStorage)

export function resolveTemplateImageStorage(
  storage: TemplateImageStorageProvider
): TemplateImageStorage {
  return typeof storage === "function" ? storage() : storage
}

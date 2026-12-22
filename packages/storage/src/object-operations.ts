import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3"
import { Readable } from "node:stream"
import { ObjectNotFoundError, type ObjectStorage, type StorageObjectMetadata } from "@/storage.js"

type ObjectOperations = Pick<
  ObjectStorage,
  "copyObject" | "deleteObject" | "getObject" | "headObject" | "putObject"
>

function assertKey(key: string): void {
  if (key.length === 0) {
    throw new TypeError("Object key must not be empty")
  }
}

function encodeCopySource(bucket: string, key: string): string {
  return `${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`
}

function isNoSuchKeyError(error: unknown): boolean {
  if (
    !(error instanceof NoSuchKey) &&
    (!(error instanceof Error) || error.name !== "NoSuchKey")
  ) return false
  if (!(error instanceof Error)) return false
  const metadata = "$metadata" in error ? error.$metadata : undefined
  return (
    metadata !== null &&
    typeof metadata === "object" &&
    "httpStatusCode" in metadata &&
    metadata.httpStatusCode === 404
  )
}

function toReadable(body: unknown): Readable | undefined {
  if (body === undefined) return undefined
  if (body instanceof Readable) return body
  throw new TypeError("Object storage returned a non-readable response body")
}

function toMetadata(response: {
  ContentLength?: number | undefined
  ContentType?: string | undefined
  ETag?: string | undefined
  LastModified?: Date | undefined
}): StorageObjectMetadata {
  return {
    ...(response.ContentLength === undefined
      ? {}
      : { contentLength: response.ContentLength }),
    ...(response.ContentType === undefined
      ? {}
      : { contentType: response.ContentType }),
    ...(response.ETag === undefined ? {} : { etag: response.ETag }),
    ...(response.LastModified === undefined
      ? {}
      : { lastModified: response.LastModified }),
  }
}

export function createObjectOperations(
  client: Pick<S3Client, "send">,
  bucket: string,
): ObjectOperations {
  return {
    async copyObject({ destinationKey, sourceKey }) {
      assertKey(sourceKey)
      assertKey(destinationKey)
      await client.send(
        new CopyObjectCommand({
          Bucket: bucket,
          CopySource: encodeCopySource(bucket, sourceKey),
          Key: destinationKey,
        }),
      )
    },

    async deleteObject(key) {
      assertKey(key)
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    },

    async getObject(key) {
      assertKey(key)
      let response
      try {
        response = await client.send(
          new GetObjectCommand({ Bucket: bucket, Key: key }),
        )
      } catch (error) {
        if (isNoSuchKeyError(error)) throw new ObjectNotFoundError()
        throw error
      }
      return {
        body: toReadable(response.Body),
        ...toMetadata(response),
      }
    },

    async headObject(key) {
      assertKey(key)
      const response = await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      )
      return toMetadata(response)
    },

    async putObject({ body, contentLength, contentType, ifNoneMatch, key }) {
      assertKey(key)
      await client.send(
        new PutObjectCommand({
          Body: body,
          Bucket: bucket,
          ContentLength: contentLength,
          ContentType: contentType,
          IfNoneMatch: ifNoneMatch,
          Key: key,
        }),
      )
    },
  }
}

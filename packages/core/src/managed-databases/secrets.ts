import { CoreInternalError } from "../errors/index.js"
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"
import { serverEnv } from "@workspace/env/server"

function key(): Buffer {
  const value = serverEnv.NEON_DATABASE_ENCRYPTION_KEY
  if (!value)
    throw new CoreInternalError("Database credential encryption is not configured")
  const decoded = /^[A-Fa-f0-9]{64}$/.test(value)
    ? Buffer.from(value, "hex")
    : Buffer.from(value, "base64")
  if (decoded.length !== 32)
    throw new CoreInternalError("Database credential key must contain 32 bytes")
  return decoded
}

export function encryptDatabaseUri(uri: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key(), iv)
  const ciphertext = Buffer.concat([cipher.update(uri, "utf8"), cipher.final()])
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".")
}

export function decryptDatabaseUri(value: string): string {
  const [version, iv, tag, data, extra] = value.split(".")
  if (version !== "v1") {
    throw new CoreInternalError("Stored database credential has an unsupported format")
  }
  if (!iv || !tag || !data || extra !== undefined) {
    throw new CoreInternalError("Stored database credential has an unsupported format")
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key(),
    Buffer.from(iv, "base64url")
  )
  decipher.setAuthTag(Buffer.from(tag, "base64url"))
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8")
}

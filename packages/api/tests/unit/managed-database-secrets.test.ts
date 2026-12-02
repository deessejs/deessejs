import { describe, expect, it, vi } from "vitest"

const config = vi.hoisted(() => ({
  encryptionKey: Buffer.alloc(32, 7).toString("base64"),
}))

vi.mock("@workspace/env/server", () => ({
  serverEnv: {
    get NEON_DATABASE_ENCRYPTION_KEY() {
      return config.encryptionKey
    },
  },
}))

import {
  decryptDatabaseUri,
  encryptDatabaseUri,
} from "../../src/core/managed-databases/secrets.js"

describe("managed database credential encryption", () => {
  it("round-trips credentials without storing the plaintext", () => {
    const uri = "postgresql://app:private-password@ep-example.neon.tech/app"

    const encrypted = encryptDatabaseUri(uri)

    expect(encrypted).not.toContain(uri)
    expect(encrypted).not.toContain("private-password")
    expect(decryptDatabaseUri(encrypted)).toBe(uri)
  })

  it("rejects modified ciphertext", () => {
    const encrypted = encryptDatabaseUri("postgresql://example")
    const [version, iv, tag, data] = encrypted.split(".")
    const changed = `${version}.${iv}.${tag}.${data}x`

    expect(() => decryptDatabaseUri(changed)).toThrow()
  })
})

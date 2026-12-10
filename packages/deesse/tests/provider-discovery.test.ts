import { describe, expect, it, vi } from "vitest"

vi.mock("@workspace/database", async () => {
  const { drizzle } = await import("drizzle-orm/postgres-js")
  const schema = await import("@workspace/database/schema")
  return { db: drizzle.mock({ schema }) }
})

import { auth } from "../src/index.js"
import { AUTH_BASE_PATH, AUTH_ISSUER } from "../src/auth/issuer.js"

describe("OIDC provider discovery", () => {
  it("serves discovery at the configured issuer path", async () => {
    const response = await auth.handler(
      new Request(`${AUTH_ISSUER}/.well-known/openid-configuration`)
    )

    expect(response.status).toBe(200)
    const metadata: unknown = await response.json()
    expect(metadata).toMatchObject({
      issuer: AUTH_ISSUER,
      authorization_endpoint: `${AUTH_ISSUER}/oauth2/authorize`,
      token_endpoint: `${AUTH_ISSUER}/oauth2/token`,
      jwks_uri: `${AUTH_ISSUER}/jwks`,
    })
    expect(new URL(AUTH_ISSUER).pathname).toBe(AUTH_BASE_PATH)
  })

  it("keeps the explicit Admin contribution first and Next cookies last on the product runtime", () => {
    const pluginIds = auth.options.plugins?.map(({ id }) => id) ?? []

    expect(pluginIds[0]).toBe("admin")
    expect(pluginIds.at(-1)).toBe("next-cookies")
    expect(pluginIds.filter((id) => id === "admin")).toHaveLength(1)
    expect(pluginIds).toEqual(expect.arrayContaining([
      "jwt",
      "oauth-provider",
      "cimd",
      "device-authorization",
      "bearer",
      "organization",
    ]))
  })
})

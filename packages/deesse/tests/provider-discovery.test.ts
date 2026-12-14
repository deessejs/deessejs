import { describe, expect, it, vi } from "vitest"

vi.mock("@workspace/database", async () => {
  const { drizzle } = await import("drizzle-orm/postgres-js")
  const schema = await import("@workspace/database/schema")
  return { db: drizzle.mock({ schema }) }
})

import { getDeesse } from "../src/index.js"

describe("OIDC provider discovery", () => {
  it("serves discovery at the configured issuer path", async () => {
    const issuer = getDeesse().issuer
    if (!issuer) throw new Error("Product runtime requires a configured Deesse public origin")
    const response = await getDeesse().auth.handler(
      new Request(`${issuer}/.well-known/openid-configuration`)
    )

    expect(response.status).toBe(200)
    const metadata: unknown = await response.json()
    expect(metadata).toMatchObject({
      issuer,
      authorization_endpoint: `${issuer}/oauth2/authorize`,
      token_endpoint: `${issuer}/oauth2/token`,
      jwks_uri: `${issuer}/jwks`,
    })
    expect(new URL(issuer).pathname).toBe(getDeesse().paths.auth)
    expect(getDeesse().auth.options.basePath).toBe(getDeesse().paths.auth)
  })

  it("keeps the explicit Admin contribution first and Next cookies last on the product runtime", () => {
    const pluginIds = getDeesse().auth.options.plugins?.map(({ id }) => id) ?? []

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

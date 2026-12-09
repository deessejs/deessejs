import { describe, expect, it } from "vitest"
import { AUTH_ISSUER, auth } from "../../src/auth/index.js"
import { AUTH_BASE_PATH } from "../../src/auth/issuer.js"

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
})

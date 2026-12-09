import { describe, expect, it } from "vitest"
import {
  AUTH_BASE_PATH,
  createAuthIssuer,
  getAuthIssuerProtocol,
} from "../../src/auth/issuer.js"
import { FIRST_PARTY_OIDC_CLIENT_FIXTURE } from "./fixtures/first-party-oidc-client.js"

describe("first-party OIDC provider contract", () => {
  it("builds one canonical issuer from the API origin and auth path", () => {
    expect(createAuthIssuer("https://api.example.test")).toBe(
      `https://api.example.test${AUTH_BASE_PATH}`
    )
    expect(createAuthIssuer("https://api.example.test/")).toBe(
      `https://api.example.test${AUTH_BASE_PATH}`
    )
    expect(createAuthIssuer("https://api.example.test/old/path")).toBe(
      `https://api.example.test${AUTH_BASE_PATH}`
    )
  })

  it("uses only an HTTP or HTTPS issuer scheme for provider endpoints", () => {
    expect(getAuthIssuerProtocol("http://localhost:3001/api/v1/auth")).toBe(
      "http"
    )
    expect(
      getAuthIssuerProtocol("https://api.example.test/api/v1/auth")
    ).toBe("https")
    expect(() =>
      getAuthIssuerProtocol("ftp://api.example.test/api/v1/auth")
    ).toThrow("Unsupported auth issuer protocol: ftp:")
  })

  it("keeps the synthetic local client within the first-party test policy", () => {
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE).toEqual({
      client_name: "DeesseJS first-party POC (local only)",
      redirect_uris: ["http://127.0.0.1:4173/oidc/callback"],
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      require_pkce: true,
      scope: "openid",
      subject_type: "public",
      resources: [],
      skip_consent: false,
    })
    expect("clientSecret" in FIRST_PARTY_OIDC_CLIENT_FIXTURE).toBe(false)
    expect("client_secret" in FIRST_PARTY_OIDC_CLIENT_FIXTURE).toBe(false)
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE.redirect_uris).toEqual([
      "http://127.0.0.1:4173/oidc/callback",
    ])
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE.scope.split(" ")).toEqual([
      "openid",
    ])
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE.resources).toEqual([])
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE.grant_types).not.toContain(
      "refresh_token"
    )
    expect(FIRST_PARTY_OIDC_CLIENT_FIXTURE.skip_consent).toBe(false)
  })
})

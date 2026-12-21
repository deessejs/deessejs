import { describe, expect, it } from "vitest"
import { DEESSE_API_PREFIX, resolveDeesseIssuer, resolveDeessePaths } from "../src/paths.js"

describe("Deesse mount paths and public issuer", () => {
  it("derives default auth and RPC mounts from the default API prefix", () => {
    expect(resolveDeessePaths()).toEqual({
      apiPrefix: DEESSE_API_PREFIX,
      auth: `${DEESSE_API_PREFIX}/auth`,
      rpc: `${DEESSE_API_PREFIX}/rpc`,
    })
  })

  it("derives both mounts from a custom prefix and retains explicit path overrides", () => {
    expect(resolveDeessePaths({ apiPrefix: "/api/v2" })).toEqual({
      apiPrefix: "/api/v2",
      auth: "/api/v2/auth",
      rpc: "/api/v2/rpc",
    })
    expect(resolveDeessePaths({ apiPrefix: "/api/v2", auth: "/identity/auth", rpc: "/identity/rpc" })).toEqual({
      apiPrefix: "/api/v2",
      auth: "/identity/auth",
      rpc: "/identity/rpc",
    })
    expect(() => resolveDeessePaths({ apiPrefix: "/api/v2/" })).toThrow("Invalid Deesse API prefix path")
  })

  it("normalizes an origin and resolves the issuer from the actual auth mount", () => {
    expect(resolveDeesseIssuer("https://api.example.test/", "/api/v2/auth")).toBe(
      "https://api.example.test/api/v2/auth",
    )
    expect(resolveDeesseIssuer("http://localhost:3001", "/api/v1/auth")).toBe(
      "http://localhost:3001/api/v1/auth",
    )
  })

  it("rejects an origin that contains an untrusted path or unsupported scheme", () => {
    expect(() => resolveDeesseIssuer("https://api.example.test/old/path", "/api/v1/auth")).toThrow("must be an origin")
    expect(() => resolveDeesseIssuer("ftp://api.example.test", "/api/v1/auth")).toThrow("HTTP or HTTPS")
  })
})

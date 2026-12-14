import { createSign, generateKeyPairSync } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { inject } from "vitest"
import { getDeesse } from "@workspace/deesse"
import { serverEnv } from "@workspace/env/server"
import { apiHost } from "../../src/host.js"

const POSTGRES_READY = inject("postgres:ready") === true
const canonicalIssuer = getDeesse().issuer
if (!canonicalIssuer) throw new Error("MCP test runtime requires a configured Deesse public origin")
const resource = new URL(serverEnv.MCP_RESOURCE_URL)
const signingKey = generateKeyPairSync("rsa", { modulusLength: 2048 })
const publicJwk = {
  ...signingKey.publicKey.export({ format: "jwk" }),
  kid: "pr724-local-test-key",
}
const responses: Array<{ status: number; challenge: string | null }> = []

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url")

const signAccessToken = (scope: string) => {
  const header = encode({ alg: "RS256", kid: publicJwk.kid, typ: "at+jwt" })
  const payload = encode({
    iss: canonicalIssuer,
    aud: serverEnv.MCP_RESOURCE_URL,
    sub: "pr724-local-synthetic-principal",
    azp: "pr724-local-test-client",
    scope,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60,
  })
  const input = `${header}.${payload}`
  const signer = createSign("RSA-SHA256")
  signer.update(input)
  signer.end()
  return `${input}.${signer.sign(signingKey.privateKey, "base64url")}`
}

function createClient(scope: string) {
  const token = signAccessToken(scope)
  const transport = new StreamableHTTPClientTransport(resource, {
    fetch: async (url, init) => {
      const headers = new Headers(init?.headers)
      headers.set("authorization", `Bearer ${token}`)
      const response = await apiHost.fetch(new Request(url, { ...init, headers }))
      responses.push({
        status: response.status,
        challenge: response.headers.get("www-authenticate"),
      })
      return response
    },
  })
  const client = new Client(
    { name: "PR 724 local synthetic principal", version: "1.0.0" },
    { versionNegotiation: { mode: "auto" } },
  )
  return { client, transport }
}

afterEach(() => {
  responses.length = 0
  vi.unstubAllGlobals()
})

describe.skipIf(!POSTGRES_READY)("MCP authorization with a local synthetic principal", () => {
  it("allows the authorized organization tool and denies insufficient scope", async () => {
    const originalFetch = globalThis.fetch
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url === `${canonicalIssuer}/jwks`) {
        return Response.json({ keys: [publicJwk] })
      }
      return originalFetch(input, init)
    })

    const allowed = createClient("organizations:read")
    try {
      await allowed.client.connect(allowed.transport)
      await allowed.client.listTools()
      const result = await allowed.client.callTool({
        name: "list_my_organizations",
        arguments: {},
      })
      expect(result.isError).not.toBe(true)
      expect(result.content).toContainEqual({
        type: "text",
        text: JSON.stringify({ organizations: [] }),
      })
    } finally {
      await allowed.client.close()
    }

    const denied = createClient("templates:read")
    try {
      await denied.client.connect(denied.transport)
      await denied.client.listTools()
      await denied.client.callTool({
        name: "list_my_organizations",
        arguments: {},
      }).catch(() => undefined)

      const denial = [...responses].reverse().find(({ status }) => status === 403)
      expect(denial?.challenge).toContain('error="insufficient_scope"')
      expect(denial?.challenge).toContain('scope="organizations:read"')
    } finally {
      await denied.client.close()
    }
  })
})

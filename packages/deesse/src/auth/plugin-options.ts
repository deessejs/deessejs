import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import type { DeesseAuthPluginOptions } from "deesse"

// An empty resource is reported by the runtime during Better Auth initialization.
const createMcpOptions = (): NonNullable<DeesseAuthPluginOptions["mcp"]> => ({
  options: {
    resource: process.env.MCP_RESOURCE_URL ?? "",
    loginPage: "/oauth/login",
    consentPage: "/oauth/consent",
    allowPublicClientPrelogin: true,
    scopes: ["openid", "profile", "offline_access", "templates:read", "organizations:read"],
    refreshTokenReuseInterval: 0,
  },
  cimd: {
    fetchClientMetadataResource,
    metadataProfile: "mcp-2026-07-28",
  },
})

export const createAuthPluginOptions = () => ({
  jwt: {
    disableSettingJwtHeader: true,
  },
  mcp: createMcpOptions(),
  deviceAuthorization: { verificationUri: "/device" },
  bearer: {},
} satisfies DeesseAuthPluginOptions)

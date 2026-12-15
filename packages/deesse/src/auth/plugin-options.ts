import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import type { DeesseAuthPluginOptions } from "deesse"
// Loads the repository env file into process.env before the resource is read.
import "@workspace/env/server"
import { mcpResourceUrlSchema } from "@workspace/env/schema"

const createMcpOptions = (): NonNullable<DeesseAuthPluginOptions["mcp"]> => ({
  options: {
    resource: mcpResourceUrlSchema.parse(process.env.MCP_RESOURCE_URL || undefined),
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

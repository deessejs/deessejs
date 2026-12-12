import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import type { DeesseAuthPluginOptions } from "deesse"
import { serverEnv } from "@workspace/env/server"

const mcpOptions: NonNullable<DeesseAuthPluginOptions["mcp"]> = {
  options: {
    resource: serverEnv.MCP_RESOURCE_URL,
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
}

export const authPluginOptions = {
  jwt: {
    disableSettingJwtHeader: true,
  },
  mcp: mcpOptions,
  deviceAuthorization: { verificationUri: "/device" },
  bearer: {},
} satisfies DeesseAuthPluginOptions

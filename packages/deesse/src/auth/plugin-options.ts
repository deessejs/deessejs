import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import type { DeesseAuthPluginOptions } from "deesse"
import { serverEnv } from "@workspace/env/server"
import { AUTH_ISSUER } from "./issuer.js"

export const authPluginOptions = {
  jwt: {
    jwt: { issuer: AUTH_ISSUER },
    disableSettingJwtHeader: true,
  },
  mcp: {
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
  },
  deviceAuthorization: { verificationUri: "/device" },
  bearer: {},
  admin: { defaultRole: "user", adminRoles: ["admin"] },
} satisfies DeesseAuthPluginOptions

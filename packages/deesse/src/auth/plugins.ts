import type { BetterAuthPlugin } from "better-auth"
import { cimd } from "@better-auth/cimd"
import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import { mcp } from "@better-auth/mcp"
import { nextCookies } from "better-auth/next-js"
import { bearer, deviceAuthorization, jwt } from "better-auth/plugins"
import { serverEnv } from "@workspace/env/server"
import { AUTH_ISSUER } from "./issuer.js"
import { organizationPlugin } from "./organization/plugin.js"
import { stripePlugin } from "./config.js"

export const nativeAuthPluginsBefore: BetterAuthPlugin[] = [
  jwt({ jwt: { issuer: AUTH_ISSUER }, disableSettingJwtHeader: true }),
  mcp({
    resource: serverEnv.MCP_RESOURCE_URL,
    loginPage: "/oauth/login",
    consentPage: "/oauth/consent",
    allowPublicClientPrelogin: true,
    scopes: ["openid", "profile", "offline_access", "templates:read", "organizations:read"],
    refreshTokenReuseInterval: 0,
  }),
  cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
  deviceAuthorization({ verificationUri: "/device" }),
  bearer(),
]

export const nativeAuthPluginsAfter: BetterAuthPlugin[] = [
  organizationPlugin,
  ...(stripePlugin ? [stripePlugin] : []),
  nextCookies(),
]

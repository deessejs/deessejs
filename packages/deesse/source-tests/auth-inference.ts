import { cimd } from "@better-auth/cimd"
import { mcp } from "@better-auth/mcp"
import { betterAuth } from "better-auth"
import { admin as betterAuthAdmin, bearer, deviceAuthorization, jwt } from "better-auth/plugins"
import type { getDeesse } from "../src/index.js"
import { createAuthConfig } from "../src/auth/config.js"
import { stripe } from "../src/auth/stripe/plugin.js"
import { createAuthPluginOptions } from "../src/auth/plugin-options.js"
import { nextCookies } from "better-auth/next-js"
import { createOrganizationPlugin } from "../src/auth/organization/plugin.js"

const authConfig = createAuthConfig()
const authPluginOptions = createAuthPluginOptions()
const organizationPlugin = createOrganizationPlugin()

type Assert<T extends true> = T

const nativeProductAuth = betterAuth({
  ...authConfig,
  plugins: [
    betterAuthAdmin({ defaultRole: "user", adminRoles: ["admin"] }),
    jwt(authPluginOptions.jwt),
    mcp(authPluginOptions.mcp.options),
    cimd(authPluginOptions.mcp.cimd),
    deviceAuthorization(authPluginOptions.deviceAuthorization),
    bearer(authPluginOptions.bearer),
    organizationPlugin,
    ...stripe.definition.handler().auth.serverPlugins,
    nextCookies(),
  ],
})

type NativeSession = typeof nativeProductAuth.$Infer.Session.session
type NativeUser = typeof nativeProductAuth.$Infer.Session.user
type ProductSession = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["session"]
type ProductUser = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["user"]

export type AuthInferenceContract = [
  Assert<"activeOrganizationId" extends keyof NativeSession ? true : false>,
  Assert<"activeOrganizationId" extends keyof ProductSession ? true : false>,
  Assert<"role" extends keyof NativeUser ? true : false>,
  Assert<"role" extends keyof ProductUser ? true : false>,
  Assert<"banned" extends keyof NativeUser ? true : false>,
  Assert<"banned" extends keyof ProductUser ? true : false>,
]

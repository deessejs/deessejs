import { cimd } from "@better-auth/cimd"
import { mcp } from "@better-auth/mcp"
import { betterAuth, type Auth as BetterAuthAuth } from "better-auth"
import { admin as betterAuthAdmin, bearer, deviceAuthorization, jwt } from "better-auth/plugins"
import { getDeesse } from "@workspace/deesse"
import type { Session, User } from "@workspace/deesse/auth/types"
import { createDeesse, type BetterAuthInstance, type ComposedBetterAuthOptions, type DatabaseAdapter, type PluginOutputOf } from "deesse"
import { admin as deesseAdmin } from "deesse/plugins/admin"
import { organization as deesseOrganization } from "deesse/plugins/organization"
import { createOrganizationOptions, createOrganizationPlugin } from "../src/auth/organization/plugin.js"
import { createAuthOptions } from "../src/auth/options.js"
import { createAuthConfig } from "../src/auth/config.js"
import { stripe } from "../src/auth/stripe/plugin.js"
import { createAuthPluginOptions } from "../src/auth/plugin-options.js"
import { nextCookies } from "better-auth/next-js"
import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"
import * as databaseSchema from "@workspace/database/schema"
import { API_PREFIX } from "../src/api-prefix.js"

const authOptions = createAuthOptions()
const authConfig = createAuthConfig()
const authPluginOptions = createAuthPluginOptions()
const organizationPlugin = createOrganizationPlugin()
const databaseAdapter = drizzleAdapter(db, { schema: databaseSchema })

type Equal<T, U> = (<V>() => V extends T ? 1 : 2) extends (<V>() => V extends U ? 1 : 2) ? true : false
type Assert<T extends true> = T
type AssertFalse<T extends false> = T

declare const database: DatabaseAdapter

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


const configuredProductPlugins = [deesseOrganization(createOrganizationOptions()), stripe, deesseAdmin({ defaultRole: "user", adminRoles: ["admin"] })] as const
const configuredDeesse = createDeesse({
  database: databaseAdapter,
  auth: authOptions,
  publicOrigin: "https://ci.example.com",
  paths: { apiPrefix: API_PREFIX },
  plugins: configuredProductPlugins,
})

type NativeProductSession = typeof nativeProductAuth.$Infer.Session.session
type NativeProductUser = typeof nativeProductAuth.$Infer.Session.user
const optionsOnlyDeesse = createDeesse({
  database: databaseAdapter,
  auth: authOptions,
  publicOrigin: "https://ci.example.com",
  paths: { apiPrefix: API_PREFIX },
})
type ProductOptionsSession = typeof optionsOnlyDeesse.auth.$Infer.Session.session
type ProductOptionsUser = typeof optionsOnlyDeesse.auth.$Infer.Session.user
type ComposedNativeAuth = BetterAuthInstance<
  ComposedBetterAuthOptions<typeof authOptions, typeof configuredProductPlugins>
>
type ComposedNativeSession = ComposedNativeAuth["$Infer"]["Session"]["session"]
type ComposedNativeUser = ComposedNativeAuth["$Infer"]["Session"]["user"]
type AdminPluginOutput = PluginOutputOf<(typeof configuredProductPlugins)[2]>
type AdminNativePlugin = AdminPluginOutput extends { auth: { serverPlugins: readonly (infer TPlugin)[] } }
  ? TPlugin
  : never
type AdminNativeAuth = BetterAuthAuth<{ plugins: [AdminNativePlugin] }>
type AdminContributionUser = AdminNativeAuth["$Infer"]["Session"]["user"]
type ConfiguredSession = typeof configuredDeesse.auth.$Infer.Session.session
type ConfiguredUser = typeof configuredDeesse.auth.$Infer.Session.user
type PublicProductSession = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["session"]
type PublicProductUser = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["user"]

type NativeOrganizationFieldPresent = Assert<
  "activeOrganizationId" extends keyof NativeProductSession ? true : false
>
type PublicOrganizationFieldPresent = Assert<
  "activeOrganizationId" extends keyof PublicProductSession ? true : false
>
type ConfiguredOrganizationFieldPresent = Assert<
  "activeOrganizationId" extends keyof ConfiguredSession ? true : false
>
type NativeAndPublicSessionMatch = Assert<Equal<NativeProductSession, PublicProductSession>>
type NativeAndPublicUserMatch = Assert<Equal<NativeProductUser, PublicProductUser>>
type NativeAndConfiguredSessionMatch = Assert<Equal<NativeProductSession, ConfiguredSession>>
type NativeAndConfiguredUserMatch = Assert<Equal<NativeProductUser, ConfiguredUser>>
type NativeAdminRolePresent = Assert<"role" extends keyof NativeProductUser ? true : false>
type NativeAdminBanPresent = Assert<"banned" extends keyof NativeProductUser ? true : false>
type ProductOptionsOrganizationAbsent = AssertFalse<"activeOrganizationId" extends keyof ProductOptionsSession ? true : false>
type ProductOptionsAdminRoleAbsent = AssertFalse<"role" extends keyof ProductOptionsUser ? true : false>
type ProductOptionsAdminBanAbsent = AssertFalse<"banned" extends keyof ProductOptionsUser ? true : false>
type AdminContributionRolePresent = Assert<"role" extends keyof AdminContributionUser ? true : false>
type AdminContributionBanPresent = Assert<"banned" extends keyof AdminContributionUser ? true : false>
type ScopedSessionAliasMatches = Assert<Equal<Session, PublicProductSession>>
type ScopedUserAliasMatches = Assert<Equal<User, PublicProductUser>>
type ProductAdminRolePresent = Assert<"role" extends keyof PublicProductUser ? true : false>
type ProductAdminBanPresent = Assert<"banned" extends keyof PublicProductUser ? true : false>
type ConfiguredAdminRolePresent = Assert<"role" extends keyof ConfiguredUser ? true : false>
type ConfiguredAdminBanPresent = Assert<"banned" extends keyof ConfiguredUser ? true : false>
type ComposedOrganizationFieldPresent = Assert<
  "activeOrganizationId" extends keyof ComposedNativeSession ? true : false
>
type ComposedAdminRolePresent = Assert<"role" extends keyof ComposedNativeUser ? true : false>
type ComposedAdminBanPresent = Assert<"banned" extends keyof ComposedNativeUser ? true : false>

const nativeWithoutPlugins = betterAuth({ plugins: [] })
const deesseWithoutPlugins = createDeesse({ database, auth: {} })

type NativeDefaultSession = typeof nativeWithoutPlugins.$Infer.Session.session
type DeesseDefaultSession = typeof deesseWithoutPlugins.auth.$Infer.Session.session
type NativeDefaultUser = typeof nativeWithoutPlugins.$Infer.Session.user
type DeesseDefaultUser = typeof deesseWithoutPlugins.auth.$Infer.Session.user
type EmptySessionMatchesNative = Assert<Equal<DeesseDefaultSession, NativeDefaultSession>>
type EmptyUserMatchesNative = Assert<Equal<DeesseDefaultUser, NativeDefaultUser>>
type OrganizationAbsentByDefault = AssertFalse<
  "activeOrganizationId" extends keyof DeesseDefaultSession ? true : false
>
type AdminRoleAbsentByDefault = AssertFalse<"role" extends keyof DeesseDefaultUser ? true : false>
type AdminBanAbsentByDefault = AssertFalse<"banned" extends keyof DeesseDefaultUser ? true : false>
type JwtEndpointAbsentByDefault = AssertFalse<
  "getToken" extends keyof typeof deesseWithoutPlugins.auth.api ? true : false
>

export type AuthInferenceAssertions = [
  NativeOrganizationFieldPresent,
  PublicOrganizationFieldPresent,
  ConfiguredOrganizationFieldPresent,
  NativeAndPublicSessionMatch,
  NativeAndPublicUserMatch,
  NativeAndConfiguredSessionMatch,
  NativeAndConfiguredUserMatch,
  NativeAdminRolePresent,
  NativeAdminBanPresent,
  ProductOptionsOrganizationAbsent,
  ProductOptionsAdminRoleAbsent,
  ProductOptionsAdminBanAbsent,
  AdminContributionRolePresent,
  AdminContributionBanPresent,
  ScopedSessionAliasMatches,
  ScopedUserAliasMatches,
  ProductAdminRolePresent,
  ProductAdminBanPresent,
  ConfiguredAdminRolePresent,
  ConfiguredAdminBanPresent,
  ComposedOrganizationFieldPresent,
  ComposedAdminRolePresent,
  ComposedAdminBanPresent,
  EmptySessionMatchesNative,
  EmptyUserMatchesNative,
  OrganizationAbsentByDefault,
  AdminRoleAbsentByDefault,
  AdminBanAbsentByDefault,
  JwtEndpointAbsentByDefault,
]

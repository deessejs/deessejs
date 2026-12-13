import { createDeesse, type DatabaseAdapter } from "deesse"
import { admin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"

type Assert<T extends true> = T
type AssertFalse<T extends false> = T

declare const database: DatabaseAdapter

const withOrganizationAndAdmin = createDeesse({
  database,
  auth: { jwt: { expirationTime: "15m" } },
  plugins: [organization(), admin({ defaultRole: "user", adminRoles: ["admin"] })],
})
const organizationOnly = createDeesse({ database, auth: {}, plugins: [organization()] })
const adminOnly = createDeesse({ database, auth: {}, plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })] })

type CombinedSession = typeof withOrganizationAndAdmin.auth.$Infer.Session.session
type CombinedUser = typeof withOrganizationAndAdmin.auth.$Infer.Session.user
type OrganizationOnlySession = typeof organizationOnly.auth.$Infer.Session.session
type OrganizationOnlyUser = typeof organizationOnly.auth.$Infer.Session.user
type AdminOnlySession = typeof adminOnly.auth.$Infer.Session.session
type AdminOnlyUser = typeof adminOnly.auth.$Infer.Session.user

export type FrameworkAuthAssertions = [
  Assert<"activeOrganizationId" extends keyof CombinedSession ? true : false>,
  Assert<"role" extends keyof CombinedUser ? true : false>,
  Assert<"banned" extends keyof CombinedUser ? true : false>,
  Assert<"activeOrganizationId" extends keyof OrganizationOnlySession ? true : false>,
  AssertFalse<"role" extends keyof OrganizationOnlyUser ? true : false>,
  AssertFalse<"banned" extends keyof OrganizationOnlyUser ? true : false>,
  AssertFalse<"activeOrganizationId" extends keyof AdminOnlySession ? true : false>,
  Assert<"role" extends keyof AdminOnlyUser ? true : false>,
]

type CombinedApi = typeof withOrganizationAndAdmin.auth.api
type OrganizationOnlyApi = typeof organizationOnly.auth.api
type AdminOnlyApi = typeof adminOnly.auth.api

export type FrameworkApiAssertions = [
  Assert<"createOrganization" extends keyof CombinedApi ? true : false>,
  Assert<"listUsers" extends keyof CombinedApi ? true : false>,
  AssertFalse<"createOrganization" extends keyof AdminOnlyApi ? true : false>,
  AssertFalse<"listUsers" extends keyof OrganizationOnlyApi ? true : false>,
]

// @ts-expect-error auth.plugins is not an auth option: Better Auth plugins enter through the plugins list
createDeesse({ database, auth: { plugins: [] } })

// @ts-expect-error no external Better Auth instance is accepted: createDeesse composes its own
createDeesse({ database, auth: {}, authInstance: {} })

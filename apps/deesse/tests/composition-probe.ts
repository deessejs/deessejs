import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { admin, organization } from "better-auth/plugins"

type Assert<T extends true> = T
type AssertFalse<T extends false> = T

const composeAuth = <const P extends BetterAuthPlugin[]>(plugins: P) =>
  betterAuth({ baseURL: "http://localhost:3000", secret: "x".repeat(32), plugins })

const withAdmin = composeAuth([admin()])
const withoutAdmin = composeAuth([])
const withOrganization = composeAuth([organization({})])
const withoutOrganization = composeAuth([])

export type AdminRolePresent = Assert<"role" extends keyof typeof withAdmin.$Infer.Session.user ? true : false>
export type AdminImpersonationPresent = Assert<"impersonatedBy" extends keyof typeof withAdmin.$Infer.Session.session ? true : false>
export type AdminRoleAbsent = AssertFalse<"role" extends keyof typeof withoutAdmin.$Infer.Session.user ? true : false>
export type AdminImpersonationAbsent = AssertFalse<"impersonatedBy" extends keyof typeof withoutAdmin.$Infer.Session.session ? true : false>
export type OrganizationSessionPresent = Assert<"activeOrganizationId" extends keyof typeof withOrganization.$Infer.Session.session ? true : false>
export type OrganizationSessionAbsent = AssertFalse<"activeOrganizationId" extends keyof typeof withoutOrganization.$Infer.Session.session ? true : false>

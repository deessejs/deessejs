import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { admin, bearer, organization } from "better-auth/plugins"

type Assert<T extends true> = T
type AssertFalse<T extends false> = T

type Desc<T extends BetterAuthPlugin> = { readonly id: string; readonly contribution: T }

const organizationDesc = { id: "organization", contribution: organization({}) } satisfies Desc<BetterAuthPlugin>
const adminDesc = { id: "admin", contribution: admin() } satisfies Desc<BetterAuthPlugin>
const bearerDesc = { id: "bearer", contribution: bearer() } satisfies Desc<BetterAuthPlugin>

function compose<A extends BetterAuthPlugin, B extends BetterAuthPlugin>(a: Desc<A>, b: Desc<B>) {
  const plugins: [A, B] = [a.contribution, b.contribution]
  return betterAuth({ baseURL: "http://localhost:3000", secret: "x".repeat(32), plugins })
}

const withOrganization = compose(organizationDesc, bearerDesc)
const withAdmin = compose(adminDesc, bearerDesc)

export type OrganizationSessionPresent = Assert<"activeOrganizationId" extends keyof typeof withOrganization.$Infer.Session.session ? true : false>
export type OrganizationSessionAbsent = AssertFalse<"activeOrganizationId" extends keyof typeof withAdmin.$Infer.Session.session ? true : false>
export type AdminRolePresent = Assert<"role" extends keyof typeof withAdmin.$Infer.Session.user ? true : false>
export type AdminRoleAbsent = AssertFalse<"role" extends keyof typeof withOrganization.$Infer.Session.user ? true : false>
export type CreateOrganizationPresent = Assert<"createOrganization" extends keyof typeof withOrganization.api ? true : false>
export type CreateOrganizationAbsent = AssertFalse<"createOrganization" extends keyof typeof withAdmin.api ? true : false>
export type ListUsersPresent = Assert<"listUsers" extends keyof typeof withAdmin.api ? true : false>
export type ListUsersAbsent = AssertFalse<"listUsers" extends keyof typeof withOrganization.api ? true : false>

// @ts-expect-error organization is not composed into this auth instance
void withAdmin.api.createOrganization
// @ts-expect-error admin is not composed into this auth instance
void withOrganization.api.listUsers
// @ts-expect-error compose requires exactly two descriptors
export const oneDescriptor = compose(organizationDesc)
// @ts-expect-error a raw native plugin is not a framework descriptor
export const rawPlugin = compose(organizationDesc, organization({}))

import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { admin, jwt, organization, username } from "better-auth/plugins"
import { nextCookies } from "better-auth/next-js"

type Assert<T extends true> = T
type AssertFalse<T extends false> = T

function slot<const P extends readonly BetterAuthPlugin[]>(...plugins: P): P {
  return plugins
}

function join<const A extends readonly BetterAuthPlugin[], const B extends readonly BetterAuthPlugin[]>(a: A, b: B): [...A, ...B] {
  return [...a, ...b]
}

function auth<const P extends readonly BetterAuthPlugin[]>(plugins: P) {
  return betterAuth({ baseURL: "http://localhost:3000", secret: "x".repeat(32), plugins })
}

const jwtSlot = slot(jwt())
const organizationSlot = slot(organization({}))
const adminSlot = slot(admin())
const usernameSlot = slot(username())
const nextCookiesSlot = slot(nextCookies())

const withOrganizationAndAdmin = auth(join(join(join(jwtSlot, organizationSlot), adminSlot), nextCookiesSlot))
const withOrganizationOnly = auth(join(join(jwtSlot, organizationSlot), nextCookiesSlot))
const withAdminOnly = auth(join(join(jwtSlot, adminSlot), nextCookiesSlot))

export type OrganizationSessionPresent = Assert<"activeOrganizationId" extends keyof typeof withOrganizationAndAdmin.$Infer.Session.session ? true : false>
export type OrganizationSessionAbsent = AssertFalse<"activeOrganizationId" extends keyof typeof withAdminOnly.$Infer.Session.session ? true : false>
export type AdminRolePresent = Assert<"role" extends keyof typeof withOrganizationAndAdmin.$Infer.Session.user ? true : false>
export type AdminRoleAbsent = AssertFalse<"role" extends keyof typeof withOrganizationOnly.$Infer.Session.user ? true : false>

const withStripeSlot = auth(join(join(join(join(jwtSlot, organizationSlot), adminSlot), usernameSlot), nextCookiesSlot))
const withoutStripeSlot = auth(join(join(join(jwtSlot, organizationSlot), adminSlot), nextCookiesSlot))

declare const stripeEnabled: boolean
const stripeChoice = stripeEnabled ? withStripeSlot : withoutStripeSlot

export type StripeFieldPresentWhenSlotIncluded = Assert<"username" extends keyof typeof withStripeSlot.$Infer.Session.user ? true : false>
export type StripeFieldAbsentWhenSlotEmpty = AssertFalse<"username" extends keyof typeof withoutStripeSlot.$Infer.Session.user ? true : false>
export type StripeFieldAbsentInUnion = AssertFalse<"username" extends keyof typeof stripeChoice.$Infer.Session.user ? true : false>

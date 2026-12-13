import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { admin, jwt } from "better-auth/plugins"

// Type-checked only. Each fixture states its expected result next to it.

type Equal<T, U> = (<V>() => V extends T ? 1 : 2) extends (<V>() => V extends U ? 1 : 2) ? true : false
type Assert<T extends true> = T
type AssertFalse<T extends false> = T

const jwtPlugin = jwt()
const adminPlugin = admin()

// (a) Covariant tuple concatenation of exact, known pieces. No cast, no any.
function concatContributions<const A extends readonly unknown[], const B extends readonly unknown[]>(a: A, b: B): [...A, ...B] {
  return [...a, ...b]
}
const combined = concatContributions([jwtPlugin], [adminPlugin])
// Expected positive: the concatenation is exactly the pair, in order.
export type ConcatIsExactPair = Assert<Equal<typeof combined, [typeof jwtPlugin, typeof adminPlugin]>>
// Expected negative: an extra contribution is not the same type.
export type ConcatRejectsExtra = AssertFalse<Equal<typeof combined, [typeof jwtPlugin, typeof adminPlugin, typeof jwtPlugin]>>

// (b) Higher-order composer: the options value is inferred from its argument outward.
// The spread turns the readonly tuple into the mutable tuple BetterAuthOptions accepts.
function authOptions<const P extends readonly BetterAuthPlugin[]>(plugins: P) {
  return { baseURL: "https://fixture.example", secret: "composition-probe-secret-long-enough", plugins: [...plugins] }
}
const withAdmin = betterAuth(authOptions([adminPlugin]))
const withoutAdmin = betterAuth(authOptions([jwtPlugin]))
// Expected positive: admin in the list provides the role field on the user.
export type ComposerKeepsAdminField = Assert<"role" extends keyof typeof withAdmin.$Infer.Session.user ? true : false>
// Expected negative: without admin in the list, the role field is absent.
export type ComposerOmitsAdminField = AssertFalse<"role" extends keyof typeof withoutAdmin.$Infer.Session.user ? true : false>

// (c) Dynamic optional contribution, isolated from the fixed ones above.
declare const adminEnabled: boolean
const optionalPlugins = adminEnabled ? [adminPlugin] : []
const withOptionalAdmin = betterAuth(authOptions(optionalPlugins))
// Expected positive: the optional admin is not guaranteed, so role is not a statically known field.
export type OptionalAdminIsNotStatic = AssertFalse<"role" extends keyof typeof withOptionalAdmin.$Infer.Session.user ? true : false>
// Expected negative: asserting role is always present must fail.
// @ts-expect-error the optional admin does not make role statically present
export type OptionalAdminCannotBeClaimedPresent = Assert<"role" extends keyof typeof withOptionalAdmin.$Infer.Session.user ? true : false>

import { betterAuth } from "better-auth"
import { createDeesse, type DatabaseAdapter, type DeesseInstance } from "deesse"

type Equal<T, U> = (<V>() => V extends T ? 1 : 2) extends (<V>() => V extends U ? 1 : 2) ? true : false
type Assert<T extends true> = T
type AssertFalse<T extends false> = T

declare const database: DatabaseAdapter

const auth = { baseURL: "https://consumer.example", secret: "consumer-injected-auth-secret-long-enough" }
const injected = betterAuth({
  baseURL: "https://consumer.example",
  basePath: "/api/v1/auth",
  secret: "consumer-injected-auth-secret-long-enough",
  plugins: [],
})

const plain = createDeesse({ database, auth })
const reused = createDeesse({
  database,
  auth,
  authInstance: injected,
  paths: { apiPrefix: "/api/v1" },
})
// @ts-expect-error an object without Better Auth options and handler is not an external instance
const rejectedInstance = createDeesse({ database, auth, authInstance: { handler: 1 } })
void rejectedInstance

type PlainAuth = typeof plain.auth
type ReusedAuth = typeof reused.auth

type PlainUsesComposedInstance = Assert<Equal<PlainAuth, DeesseInstance<typeof database, typeof auth, Record<never, never>>["auth"]>>
type ReusedReturnsSuppliedInstance = Assert<Equal<ReusedAuth, typeof injected>>
type ReusedKeepsSuppliedOptions = Assert<Equal<ReusedAuth["options"], (typeof injected)["options"]>>
type ReusedKeepsDatabaseHandle = Assert<Equal<typeof reused.database, typeof plain.database>>
type PlainIsNotSuppliedInstance = AssertFalse<Equal<PlainAuth, typeof injected>>

export type InjectedAuthAssertions = [
  PlainUsesComposedInstance,
  ReusedReturnsSuppliedInstance,
  ReusedKeepsSuppliedOptions,
  ReusedKeepsDatabaseHandle,
  PlainIsNotSuppliedInstance,
]

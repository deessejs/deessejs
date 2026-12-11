import { betterAuth } from "better-auth"
import { createDeesse, type DatabaseAdapter, type DeesseInstance } from "deesse"

type Equal<T, U> = (<V>() => V extends T ? 1 : 2) extends (<V>() => V extends U ? 1 : 2) ? true : false
type Assert<T extends true> = T
type AssertFalse<T extends false> = T

declare const database: DatabaseAdapter

const auth = { baseURL: "https://consumer.example", secret: "consumer-auth-instance-removed-secret-long-enough" }
const external = betterAuth({
  baseURL: "https://consumer.example",
  basePath: "/api/v1/auth",
  secret: "consumer-auth-instance-removed-secret-long-enough",
  plugins: [],
})

const plain = createDeesse({ database, auth })
// @ts-expect-error the authInstance option is removed: createDeesse always composes its own Better Auth instance
const rejected = createDeesse({ database, auth, authInstance: external })
void rejected

type PlainAuth = typeof plain.auth

type PlainAuthIsFrameworkComposed = Assert<Equal<PlainAuth, DeesseInstance<typeof database, typeof auth, Record<never, never>>["auth"]>>
type PlainAuthIsNotExternalInstance = AssertFalse<Equal<PlainAuth, typeof external>>

export type AuthInstanceRemovedAssertions = [
  PlainAuthIsFrameworkComposed,
  PlainAuthIsNotExternalInstance,
]

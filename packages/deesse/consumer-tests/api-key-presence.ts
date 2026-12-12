import { apiKey } from "@better-auth/api-key"
import { createDeesse, type DatabaseAdapter } from "deesse"

type Assert<T extends true> = T
type AssertFalse<T extends false> = T

declare const database: DatabaseAdapter

const auth = { baseURL: "https://consumer.example", secret: "consumer-api-key-presence-secret-long-enough" }
const withApiKey = createDeesse({ database, auth: { ...auth, apiKey: apiKey() } })
const withoutApiKey = createDeesse({ database, auth })

type ApiKeyEndpointPresent = Assert<"createApiKey" extends keyof typeof withApiKey.auth.api ? true : false>
type ApiKeyEndpointAbsentByDefault = AssertFalse<"createApiKey" extends keyof typeof withoutApiKey.auth.api ? true : false>

export type ApiKeyPresenceAssertions = [
  ApiKeyEndpointPresent,
  ApiKeyEndpointAbsentByDefault,
]

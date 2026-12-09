import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { drizzle } from "drizzle-orm/postgres-js"

import { db } from "../../client.js"
import * as schema from "../../schema/index.js"

/** Builds the product's Better Auth and Deesse adapter from the private database client. */
export function createAuthDatabaseAdapter() {
  if (
    process.env.NODE_ENV === "test" &&
    !process.env.DATABASE_URL &&
    !process.env.TEST_DATABASE_URL
  ) {
    return drizzleAdapter(drizzle.mock({ schema }))
  }
  return drizzleAdapter(db)
}

import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { drizzle } from "drizzle-orm/postgres-js"
import { db } from "@workspace/database"
import * as schema from "@workspace/database/schema"

const database = process.env.NODE_ENV === "test" &&
  !process.env.DATABASE_URL &&
  !process.env.TEST_DATABASE_URL
  ? drizzle.mock({ schema })
  : db

export const authDatabase = drizzleAdapter(database)

import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"

export const databaseAdapter = drizzleAdapter(db)

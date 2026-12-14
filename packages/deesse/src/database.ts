import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"

// The adapter reads the database schema when it is built, so it is built with
// the runtime rather than when this module is imported.
export const createDatabaseAdapter = () => drizzleAdapter(db)

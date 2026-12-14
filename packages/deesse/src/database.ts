import { drizzleAdapter } from "@deessejs/drizzle-adapter"
import { db } from "@workspace/database"
import * as schema from "@workspace/database/schema"

// Supplying the static schema avoids reading `db._.fullSchema`, which would
// initialize the lazy database client before a request needs it.
export const createDatabaseAdapter = () => drizzleAdapter(db, { schema })

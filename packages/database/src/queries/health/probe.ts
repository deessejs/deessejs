import { sql } from "drizzle-orm"

import { db } from "../../client.js"

export async function probeApplicationDatabase(): Promise<void> {
  await db.execute(sql`select 1`)
}

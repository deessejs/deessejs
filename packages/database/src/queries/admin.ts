import { and, eq } from "drizzle-orm"
import { db } from "../client.js"
import { user } from "../schema/index.js"

export async function findCurrentAdminUser(userId: string) {
  const [actor] = await db
    .select()
    .from(user)
    .where(and(eq(user.id, userId), eq(user.role, "admin")))
    .limit(1)
  return actor ?? null
}

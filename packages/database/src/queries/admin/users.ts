import { eq } from "drizzle-orm"

import { db } from "../../client.js"

import { user } from "../../schema/index.js"

export async function findUserById(userId: string) {
  const [actor] = await db
    .select()
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return actor ?? null
}

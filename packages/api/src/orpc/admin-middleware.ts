import { ORPCError } from "@orpc/server"
import { and, eq } from "drizzle-orm"
import { db, user } from "@workspace/database"
import { base } from "./base.js"

export async function getCurrentAdminActor(userId: string) {
  const [actor] = await db
    .select()
    .from(user)
    .where(and(eq(user.id, userId), eq(user.role, "admin")))
    .limit(1)

  return actor ?? null
}

/** Authenticated procedures reserved for global administrators. */
export const adminProcedure = base.use(async ({ context, next }) => {
  const userId =
    context.user && context.session
      ? context.user.id
      : context.mcpIdentity?.userId

  if (!userId) {
    throw new ORPCError(context.mcpIdentity ? "FORBIDDEN" : "UNAUTHORIZED")
  }

  // Session roles can be stale, so use the current database role for both
  // session-backed calls and the verified OAuth identity used by MCP.
  const actor = await getCurrentAdminActor(userId)

  if (!actor) throw new ORPCError("FORBIDDEN")

  return next({ context: { ...context, user: actor } })
})

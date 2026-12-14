import { ORPCError } from "@orpc/server"
import { getCurrentAdminActor } from "@workspace/core/admin"
import { base } from "@/orpc/base.js"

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

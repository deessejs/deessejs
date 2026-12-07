import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"

export type AdminTemplate = Awaited<
  ReturnType<RouterClient<typeof appRouter>["admin"]["templates"]["list"]>
>["templates"][number]

import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"

export type OrganizationBlock = Awaited<
  ReturnType<RouterClient<typeof appRouter>["organization"]["blocks"]["list"]>
>["blocks"][number]

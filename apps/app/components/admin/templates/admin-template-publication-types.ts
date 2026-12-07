import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"

export type TemplatePublicationSubmission = Awaited<
  ReturnType<
    RouterClient<typeof appRouter>["admin"]["templates"]["publications"]["list"]
  >
>["submissions"][number]

export type PublicationDecision = "approve" | "reject"

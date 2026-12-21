import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  FeatureFlagStateV1,
  FeatureFlagUpdateV1,
  ManagedDatabasesPilotPreviewV1,
} from "@workspace/contracts/v1"
import { adminProcedure } from "@/orpc/middleware/admin-middleware.js"
import { authGuard } from "@/orpc/middleware/auth-middleware.js"
import { base } from "@/orpc/base.js"

const environmentUnavailable = () =>
  new ORPCError("SERVICE_UNAVAILABLE", {
    message: "Feature flag environment is unavailable.",
  })

const state = adminProcedure
  .output(FeatureFlagStateV1)
  .handler(async ({ context }) => {
    const result =
      await context.core.featureFlags.getManagedDatabasesFeatureFlagForCurrentEnvironment()
    if (result.kind === "unavailable") throw environmentUnavailable()
    return {
      ...result.state,
      updatedAt: result.state.updatedAt?.toISOString() ?? null,
    }
  })

const update = adminProcedure
  .input(FeatureFlagUpdateV1)
  .output(FeatureFlagStateV1)
  .handler(async ({ input, context }) => {
    const result = await context.core.featureFlags.updateManagedDatabasesFeatureFlag({
      enabled: input.enabled,
    })
    if (result.kind === "unavailable") throw environmentUnavailable()
    if (result.kind === "failed") throw new ORPCError("INTERNAL_SERVER_ERROR")
    return {
      ...result.state,
      updatedAt: result.state.updatedAt?.toISOString() ?? null,
    }
  })

const pilotPreview = base
  .input(z.object({ projectId: z.string().min(1) }))
  .output(ManagedDatabasesPilotPreviewV1)
  .use(authGuard)
  .handler(async ({ context, input }) => {
    const result = await context.core.featureFlags.previewManagedDatabasesForCaller({
      projectId: input.projectId,
      userId: context.user.id,
    })
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    if (result.kind === "unavailable") throw environmentUnavailable()
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")

    return {
      eligible: true,
      projectName: result.projectName,
      demonstration:
        "This protected preview uses local demonstration data. Neon gating is not live.",
    }
  })

export const featureFlagsRouter = { state, update, pilotPreview }

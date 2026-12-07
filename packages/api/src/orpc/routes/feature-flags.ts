import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  FeatureFlagStateV1,
  FeatureFlagUpdateV1,
  ManagedDatabasesPilotPreviewV1,
} from "@workspace/contracts/v1"
import { getCurrentAdminActor } from "@workspace/core/admin"
import { adminProcedure } from "../admin-middleware.js"
import { authGuard } from "../auth-middleware.js"
import { base } from "../base.js"
import {
  currentFeatureFlagEnvironment,
  FEATURE_FLAGS,
  isFeatureAvailableToUser,
  findGitHubProjectForMember,
  getManagedDatabasesFeatureFlagState,
  setManagedDatabasesFeatureFlagState,
} from "@workspace/core/feature-flags"

const environmentUnavailable = () =>
  new ORPCError("SERVICE_UNAVAILABLE", {
    message: "Feature flag environment is unavailable.",
  })

const state = adminProcedure
  .output(FeatureFlagStateV1)
  .handler(async () => {
    const resolved = currentFeatureFlagEnvironment()
    if (resolved.status !== "available") throw environmentUnavailable()
    const current = await getManagedDatabasesFeatureFlagState(resolved.environment)
    return {
      key: "managed-databases" as const,
      environment: resolved.environment,
      enabled: current?.enabled ?? FEATURE_FLAGS["managed-databases"].defaultEnabled,
      updatedAt: current?.updatedAt.toISOString() ?? null,
    }
  })

const update = adminProcedure
  .input(FeatureFlagUpdateV1)
  .output(FeatureFlagStateV1)
  .handler(async ({ input }) => {
    const resolved = currentFeatureFlagEnvironment()
    if (resolved.status !== "available") throw environmentUnavailable()
    const current = await setManagedDatabasesFeatureFlagState({
      environment: resolved.environment,
      enabled: input.enabled,
    })
    if (!current) throw new ORPCError("INTERNAL_SERVER_ERROR")
    return {
      key: current.key,
      environment: resolved.environment,
      enabled: current.enabled,
      updatedAt: current.updatedAt.toISOString(),
    }
  })

const pilotPreview = base
  .input(z.object({ projectId: z.string().min(1) }))
  .output(ManagedDatabasesPilotPreviewV1)
  .use(authGuard)
  .handler(async ({ context, input }) => {
    const project = await findGitHubProjectForMember({
      projectId: input.projectId,
      userId: context.user.id,
    })
    if (!project) throw new ORPCError("NOT_FOUND")

    const resolved = currentFeatureFlagEnvironment()
    if (resolved.status !== "available") throw environmentUnavailable()
    const current = await getManagedDatabasesFeatureFlagState(resolved.environment)
    const globallyEnabled =
      current?.enabled ?? FEATURE_FLAGS["managed-databases"].defaultEnabled
    if (
      !isFeatureAvailableToUser({
        isAdmin: Boolean(await getCurrentAdminActor(context.user.id)),
        globallyEnabled,
      })
    ) {
      throw new ORPCError("FORBIDDEN")
    }

    return {
      eligible: true,
      projectName: project.name,
      demonstration:
        "This protected preview uses local demonstration data. Neon gating is not live.",
    }
  })

export const featureFlagsRouter = { state, update, pilotPreview }

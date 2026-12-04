import { and, eq } from "drizzle-orm"
import { ORPCError } from "@orpc/server"
import { z } from "zod"
import { db, featureFlagState, githubProject, member, organization } from "@workspace/database"
import {
  FeatureFlagStateV1,
  FeatureFlagUpdateV1,
  ManagedDatabasesPilotPreviewV1,
} from "@workspace/contracts/v1"
import {
  adminProcedure,
  getCurrentAdminActor,
} from "../admin-middleware.js"
import { authGuard } from "../auth-middleware.js"
import { base } from "../base.js"
import { currentFeatureFlagEnvironment } from "../../core/feature-flags/environment.js"
import {
  FEATURE_FLAGS,
  isFeatureAvailableToUser,
  type FeatureFlagEnvironment,
} from "../../core/feature-flags/catalog.js"

const environmentUnavailable = () =>
  new ORPCError("SERVICE_UNAVAILABLE", {
    message: "Feature flag environment is unavailable.",
  })

async function getState(environment: FeatureFlagEnvironment) {
  const [state] = await db
    .select()
    .from(featureFlagState)
    .where(
      and(
        eq(featureFlagState.environment, environment),
        eq(featureFlagState.key, "managed-databases")
      )
    )
    .limit(1)
  return state
}

const state = adminProcedure
  .output(FeatureFlagStateV1)
  .handler(async () => {
    const resolved = currentFeatureFlagEnvironment()
    if (resolved.status !== "available") throw environmentUnavailable()
    const current = await getState(resolved.environment)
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
    const [current] = await db
      .insert(featureFlagState)
      .values({
        environment: resolved.environment,
        key: "managed-databases",
        enabled: input.enabled,
      })
      .onConflictDoUpdate({
        target: [featureFlagState.environment, featureFlagState.key],
        set: { enabled: input.enabled, updatedAt: new Date() },
      })
      .returning()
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
    const [project] = await db
      .select({ id: githubProject.id, name: githubProject.repositoryFullName })
      .from(githubProject)
      .innerJoin(organization, eq(githubProject.organizationId, organization.id))
      .innerJoin(
        member,
        and(
          eq(member.organizationId, organization.id),
          eq(member.userId, context.user.id)
        )
      )
      .where(eq(githubProject.id, input.projectId))
      .limit(1)
    if (!project) throw new ORPCError("NOT_FOUND")

    const resolved = currentFeatureFlagEnvironment()
    if (resolved.status !== "available") throw environmentUnavailable()
    const current = await getState(resolved.environment)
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

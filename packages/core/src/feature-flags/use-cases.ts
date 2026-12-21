import { getCurrentAdminActor } from "@/admin/persistence.js"
import { findGitHubProjectForMember, getManagedDatabasesFeatureFlagState, setManagedDatabasesFeatureFlagState } from "@/feature-flags/persistence.js"
import { currentFeatureFlagEnvironment } from "@/feature-flags/environment.js"
import { FEATURE_FLAGS, isFeatureAvailableToUser, type FeatureFlagEnvironment } from "@/feature-flags/catalog.js"

export type ManagedDatabasesFeatureFlagView = {
  key: "managed-databases"
  environment: FeatureFlagEnvironment
  enabled: boolean
  updatedAt: Date | null
}

export async function getManagedDatabasesFeatureFlagForCurrentEnvironment(): Promise<
  | { kind: "unavailable" }
  | { kind: "available"; state: ManagedDatabasesFeatureFlagView }
> {
  const resolved = currentFeatureFlagEnvironment()
  if (resolved.status !== "available") return { kind: "unavailable" }
  const current = await getManagedDatabasesFeatureFlagState(resolved.environment)
  return {
    kind: "available",
    state: {
      key: "managed-databases",
      environment: resolved.environment,
      enabled: current?.enabled ?? FEATURE_FLAGS["managed-databases"].defaultEnabled,
      updatedAt: current?.updatedAt ?? null,
    },
  }
}

export async function updateManagedDatabasesFeatureFlag(input: {
  enabled: boolean
}): Promise<
  | { kind: "unavailable" }
  | { kind: "failed" }
  | { kind: "updated"; state: ManagedDatabasesFeatureFlagView }
> {
  const resolved = currentFeatureFlagEnvironment()
  if (resolved.status !== "available") return { kind: "unavailable" }
  const current = await setManagedDatabasesFeatureFlagState({
    environment: resolved.environment,
    enabled: input.enabled,
  })
  if (!current) return { kind: "failed" }
  return {
    kind: "updated",
    state: {
      key: current.key,
      environment: resolved.environment,
      enabled: current.enabled,
      updatedAt: current.updatedAt,
    },
  }
}

export async function previewManagedDatabasesForCaller(input: {
  userId: string
  projectId: string
}): Promise<
  | { kind: "not-found" }
  | { kind: "unavailable" }
  | { kind: "forbidden" }
  | { kind: "eligible"; projectName: string }
> {
  const project = await findGitHubProjectForMember({
    projectId: input.projectId,
    userId: input.userId,
  })
  if (!project) return { kind: "not-found" }

  const resolved = currentFeatureFlagEnvironment()
  if (resolved.status !== "available") return { kind: "unavailable" }
  const current = await getManagedDatabasesFeatureFlagState(resolved.environment)
  const globallyEnabled = current?.enabled ?? FEATURE_FLAGS["managed-databases"].defaultEnabled
  const isAdmin = Boolean(await getCurrentAdminActor(input.userId))
  if (!isFeatureAvailableToUser({ isAdmin, globallyEnabled })) return { kind: "forbidden" }

  return { kind: "eligible", projectName: project.name }
}

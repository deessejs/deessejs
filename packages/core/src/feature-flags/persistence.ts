import { findFeatureFlagState, findProjectForMember as queryProjectForMember, upsertFeatureFlagState } from "@workspace/database/queries/feature-flags/state"
import type { FeatureFlagEnvironment } from "@/feature-flags/catalog.js"

export type ManagedDatabasesFeatureFlagState = {
  key: "managed-databases"
  enabled: boolean
  updatedAt: Date
}

export async function getManagedDatabasesFeatureFlagState(
  environment: FeatureFlagEnvironment
): Promise<ManagedDatabasesFeatureFlagState | undefined> {
  const state = await findFeatureFlagState({ environment, key: "managed-databases" })
  return state ? { ...state, key: "managed-databases" } : undefined
}

export async function setManagedDatabasesFeatureFlagState(input: {
  environment: FeatureFlagEnvironment
  enabled: boolean
}): Promise<ManagedDatabasesFeatureFlagState | undefined> {
  const state = await upsertFeatureFlagState({
    ...input,
    key: "managed-databases",
    updatedAt: new Date(),
  })
  return state ? { ...state, key: "managed-databases" } : undefined
}

export async function findGitHubProjectForMember(input: {
  projectId: string
  userId: string
}): Promise<{ id: string; name: string } | undefined> {
  return queryProjectForMember(input)
}

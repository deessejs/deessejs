import { and, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { featureFlagState, githubProject, member, organization } from "../../schema/index.js"

export type FeatureFlagStateRecord = {
  key: string
  enabled: boolean
  updatedAt: Date
}

type FeatureFlagEnvironment = "development" | "test" | "preview" | "production"

export async function findFeatureFlagState(input: {
  environment: FeatureFlagEnvironment
  key: "managed-databases"
}): Promise<FeatureFlagStateRecord | undefined> {
  const [state] = await db
    .select({ key: featureFlagState.key, enabled: featureFlagState.enabled, updatedAt: featureFlagState.updatedAt })
    .from(featureFlagState)
    .where(and(
      eq(featureFlagState.environment, input.environment),
      eq(featureFlagState.key, input.key)
    ))
    .limit(1)
  return state
}

export async function upsertFeatureFlagState(input: {
  environment: FeatureFlagEnvironment
  key: "managed-databases"
  enabled: boolean
  updatedAt: Date
}): Promise<FeatureFlagStateRecord | undefined> {
  const [state] = await db
    .insert(featureFlagState)
    .values({ environment: input.environment, key: input.key, enabled: input.enabled })
    .onConflictDoUpdate({
      target: [featureFlagState.environment, featureFlagState.key],
      set: { enabled: input.enabled, updatedAt: input.updatedAt },
    })
    .returning({ key: featureFlagState.key, enabled: featureFlagState.enabled, updatedAt: featureFlagState.updatedAt })
  return state
}

export async function findProjectForMember(input: {
  projectId: string
  userId: string
}): Promise<{ id: string; name: string } | undefined> {
  const [project] = await db
    .select({ id: githubProject.id, name: githubProject.repositoryFullName })
    .from(githubProject)
    .innerJoin(organization, eq(githubProject.organizationId, organization.id))
    .innerJoin(
      member,
      and(
        eq(member.organizationId, organization.id),
        eq(member.userId, input.userId)
      )
    )
    .where(eq(githubProject.id, input.projectId))
    .limit(1)
  return project
}

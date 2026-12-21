import { and, eq } from "drizzle-orm"
import { db } from "@/client.js"
import { managedVercelProject } from "@/schema/managed-vercel-projects.js"

export async function createManagedVercelProjectIntent(input: {
  id: string
  organizationId: string
  projectId: string
  vercelTeamId: string
  operationKey: string
  projectName: string
  createRequestedAt: Date
}): Promise<typeof managedVercelProject.$inferSelect> {
  await db.insert(managedVercelProject).values(input).onConflictDoNothing()
  const [row] = await db
    .select()
    .from(managedVercelProject)
    .where(
      and(
        eq(managedVercelProject.organizationId, input.organizationId),
        eq(managedVercelProject.projectId, input.projectId)
      )
    )
    .limit(1)
  if (!row) throw new Error("Hosting intent could not be persisted")
  return row
}

export async function findManagedVercelProjectForProject(input: {
  organizationId: string
  projectId: string
}): Promise<{
  state: string
  vercelTeamId: string
  vercelProjectId: string | null
} | null> {
  const [row] = await db
    .select({
      state: managedVercelProject.state,
      vercelTeamId: managedVercelProject.vercelTeamId,
      vercelProjectId: managedVercelProject.vercelProjectId,
    })
    .from(managedVercelProject)
    .where(
      and(
        eq(managedVercelProject.organizationId, input.organizationId),
        eq(managedVercelProject.projectId, input.projectId)
      )
    )
    .limit(1)
  return row ?? null
}

export async function recordManagedVercelProject(input: {
  id: string
  teamId: string
  projectId: string
  updatedAt: Date
}): Promise<void> {
  const [row] = await db
    .update(managedVercelProject)
    .set({
      vercelProjectId: input.projectId,
      state: "ready",
      updatedAt: input.updatedAt,
    })
    .where(
      and(
        eq(managedVercelProject.id, input.id),
        eq(managedVercelProject.vercelTeamId, input.teamId)
      )
    )
    .returning({ id: managedVercelProject.id })
  if (!row) throw new Error("Hosting mapping could not be persisted")
}

export async function setManagedVercelProjectState(input: {
  id: string
  state: "provisioning" | "needs_reconciliation"
  updatedAt: Date
}): Promise<void> {
  await db
    .update(managedVercelProject)
    .set({
      state: input.state,
      updatedAt: input.updatedAt,
    })
    .where(eq(managedVercelProject.id, input.id))
}

import { randomUUID } from "node:crypto"
import { and, desc, eq, inArray } from "drizzle-orm"
import { z } from "zod"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import {
  db,
  githubProject,
  managedDatabaseAudit,
  managedDatabaseCredential,
  managedDatabaseOperation,
  managedDatabaseResource,
} from "@workspace/database"
import { member, organization } from "@workspace/database/schema"
import { serverEnv } from "@workspace/env/server"

import {
  provisionNeonDatabase,
  grantMigrationPrivileges,
  retrieveDirectNeonUri,
  deleteNeonProject,
  NeonApiError,
  listDatabaseSchemas,
  listNeonBranchIds,
  listRecoverableNeonProjectIds,
  listDatabaseTables,
  neonProjectExists,
  recoverNeonProject,
  selectDatabaseRows,
} from "../../core/managed-databases/neon.js"
import {
  decryptDatabaseUri,
  encryptDatabaseUri,
} from "../../core/managed-databases/secrets.js"
import { base } from "../base.js"
import { authGuard } from "../auth-middleware.js"

const errors = {
  PROJECT_NOT_FOUND: { status: 404, message: "Project not found." },
  DATABASE_NOT_FOUND: { status: 404, message: "Database not found." },
  ACCESS_DENIED: {
    status: 403,
    message: "You cannot access this project or database.",
  },
  MANAGEMENT_REQUIRED: {
    status: 403,
    message: "A project maintainer or organization admin is required.",
  },
  DATABASES_NOT_CONFIGURED: {
    status: 503,
    message: "DS-managed databases are not configured yet.",
  },
  DATABASE_NAME_CONFLICT: {
    status: 409,
    message: "A database with this name already exists in this environment.",
  },
  DATABASE_PROVISIONING_FAILED: {
    status: 502,
    message:
      "Provisioning did not finish. Retry Create to resume using the existing Neon project.",
  },
  DATABASE_DELETE_FAILED: {
    status: 502,
    message:
      "The Neon project deletion could not be confirmed. Retry deletion to reconcile its status.",
  },
  DATABASE_RESTORE_FAILED: {
    status: 502,
    message:
      "The existing Neon project could not be restored and verified. Check its status before trying again.",
  },
  RECOVERY_EXPIRED: {
    status: 409,
    message: "The Neon project recovery window has expired.",
  },
  DATABASE_OPERATION_PENDING: {
    status: 409,
    message: "A database restore is still in progress or needs reconciliation.",
  },
}

async function projectAccess(userId: string, projectId: string) {
  const rows = await db
    .select({
      id: githubProject.id,
      organizationId: githubProject.organizationId,
      role: member.role,
      name: githubProject.repositoryFullName,
    })
    .from(githubProject)
    .innerJoin(organization, eq(githubProject.organizationId, organization.id))
    .innerJoin(
      member,
      and(eq(member.organizationId, organization.id), eq(member.userId, userId))
    )
    .where(eq(githubProject.id, projectId))
    .limit(1)
  return rows[0] ?? null
}

function hasPostgresCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  )
}

async function authorizeProject(
  userId: string,
  projectId: string,
  requireManager = false
) {
  const project = await projectAccess(userId, projectId)
  if (!project) return null
  if (requireManager && !hasManagingRole(project.role)) return null
  return project
}

async function authorizeDatabase(
  userId: string,
  projectId: string,
  databaseId: string,
  requireManager = false
) {
  const project = await authorizeProject(userId, projectId, requireManager)
  if (!project) return null
  const rows = await db
    .select()
    .from(managedDatabaseResource)
    .where(
      and(
        eq(managedDatabaseResource.id, databaseId),
        eq(managedDatabaseResource.projectId, projectId)
      )
    )
    .limit(1)
  return rows[0] ?? null
}

type ProvisioningInput = {
  id: string
  operationId: string
  projectId: string
  name: string
  regionId: string
  providerProjectId: string | null
  providerBranchId: string | null
  providerDatabaseName: string | null
  allowProviderCreate: boolean
}

async function provisionManagedDatabase(
  input: ProvisioningInput,
  fail: () => never
) {
  const now = new Date()
  await db
    .update(managedDatabaseResource)
    .set({ status: "provisioning", updatedAt: now })
    .where(eq(managedDatabaseResource.id, input.id))
  await db
    .update(managedDatabaseOperation)
    .set({
      status: "running",
      errorCode: null,
      safeErrorSummary: null,
      updatedAt: now,
    })
    .where(eq(managedDatabaseOperation.id, input.operationId))

  try {
    const [operation] = await db
      .select()
      .from(managedDatabaseOperation)
      .where(eq(managedDatabaseOperation.id, input.operationId))
      .limit(1)
    const [ownerCredential] = await db
      .select()
      .from(managedDatabaseCredential)
      .where(
        and(
          eq(managedDatabaseCredential.databaseId, input.id),
          eq(managedDatabaseCredential.purpose, "owner")
        )
      )
      .limit(1)
    const result = await provisionNeonDatabase({
      name: input.name,
      regionId: input.regionId,
      resourceId: input.id,
      allowCreate: input.allowProviderCreate,
      ...(input.providerProjectId
        ? {
            existing: {
              projectId: input.providerProjectId,
              branchId: input.providerBranchId ?? "",
              databaseName: input.providerDatabaseName ?? "neondb",
              ownerUri: ownerCredential
                ? decryptDatabaseUri(ownerCredential.encryptedUri)
                : "",
              ...(operation?.providerOperationId
                ? { operationId: operation.providerOperationId }
                : {}),
            },
          }
        : {}),
      onProjectCreated: async (created) => {
        await db.transaction(async (tx) => {
          await tx
            .update(managedDatabaseResource)
            .set({
              providerProjectId: created.projectId,
              providerBranchId: created.branchId || null,
              providerDatabaseName: created.databaseName,
              updatedAt: new Date(),
            })
            .where(eq(managedDatabaseResource.id, input.id))
          if (created.ownerUri) {
            await tx
              .insert(managedDatabaseCredential)
              .values({
                id: randomUUID(),
                databaseId: input.id,
                purpose: "owner",
                roleName: "provider-owner",
                encryptedUri: encryptDatabaseUri(created.ownerUri),
              })
              .onConflictDoUpdate({
                target: [
                  managedDatabaseCredential.databaseId,
                  managedDatabaseCredential.purpose,
                ],
                set: {
                  roleName: "provider-owner",
                  encryptedUri: encryptDatabaseUri(created.ownerUri),
                },
              })
          }
          if (created.operationId) {
            await tx
              .update(managedDatabaseOperation)
              .set({
                providerOperationId: created.operationId,
                updatedAt: new Date(),
              })
              .where(eq(managedDatabaseOperation.id, input.operationId))
          }
        })
      },
    })
    const credentials = [
      { purpose: "owner", roleName: "provider-owner", uri: result.ownerUri },
      { purpose: "application", roleName: result.appRole, uri: result.appUri },
      { purpose: "application_unpooled", roleName: result.appRole, uri: result.appDirectUri },
      { purpose: "viewer", roleName: result.viewerRole, uri: result.viewerUri },
    ]
    for (const credential of credentials) {
      await db
        .insert(managedDatabaseCredential)
        .values({
          id: randomUUID(),
          databaseId: input.id,
          purpose: credential.purpose,
          roleName: credential.roleName,
          encryptedUri: encryptDatabaseUri(credential.uri),
        })
        .onConflictDoUpdate({
          target: [
            managedDatabaseCredential.databaseId,
            managedDatabaseCredential.purpose,
          ],
          set: {
            roleName: credential.roleName,
            encryptedUri: encryptDatabaseUri(credential.uri),
          },
        })
    }
    await db
      .update(managedDatabaseResource)
      .set({ status: "ready", updatedAt: new Date() })
      .where(eq(managedDatabaseResource.id, input.id))
    await db
      .update(managedDatabaseOperation)
      .set({ status: "succeeded", updatedAt: new Date() })
      .where(eq(managedDatabaseOperation.id, input.operationId))
  } catch {
    await db
      .update(managedDatabaseResource)
      .set({ status: "needs_reconciliation", updatedAt: new Date() })
      .where(eq(managedDatabaseResource.id, input.id))
    await db
      .update(managedDatabaseOperation)
      .set({
        status: "needs_reconciliation",
        errorCode: "provisioning_uncertain",
        safeErrorSummary: "Retry Create to resume this Neon project.",
        updatedAt: new Date(),
      })
      .where(eq(managedDatabaseOperation.id, input.operationId))
    fail()
  }

  const [resource] = await db
    .select()
    .from(managedDatabaseResource)
    .where(eq(managedDatabaseResource.id, input.id))
    .limit(1)
  const [operation] = await db
    .select()
    .from(managedDatabaseOperation)
    .where(eq(managedDatabaseOperation.id, input.operationId))
    .limit(1)
  if (!resource || !operation) fail()
  return {
    database: safeDatabase(resource),
    operation: safeOperation(operation),
  }
}

async function findCreateOperation(idempotencyKey: string) {
  const [existing] = await db
    .select({
      operation: managedDatabaseOperation,
      resource: managedDatabaseResource,
    })
    .from(managedDatabaseOperation)
    .innerJoin(
      managedDatabaseResource,
      eq(managedDatabaseOperation.databaseId, managedDatabaseResource.id)
    )
    .where(eq(managedDatabaseOperation.idempotencyKey, idempotencyKey))
    .limit(1)
  return existing
}

async function resumeCreateOperation(
  existing: NonNullable<Awaited<ReturnType<typeof findCreateOperation>>>,
  projectId: string,
  userId: string,
  failAccess: () => never,
  failProvisioning: () => never
) {
  if (
    existing.operation.type !== "create" ||
    existing.resource.projectId !== projectId ||
    existing.operation.requestedBy !== userId
  ) {
    failAccess()
  }
  if (existing.resource.status === "ready") {
    return {
      database: safeDatabase(existing.resource),
      operation: safeOperation(existing.operation),
    }
  }
  if (
    existing.resource.status !== "provisioning" &&
    existing.resource.status !== "needs_reconciliation"
  ) {
    return {
      database: safeDatabase(existing.resource),
      operation: safeOperation(existing.operation),
    }
  }
  return provisionManagedDatabase(
    {
      id: existing.resource.id,
      operationId: existing.operation.id,
      projectId: existing.resource.projectId,
      name: existing.resource.name,
      regionId: existing.resource.regionId,
      providerProjectId: existing.resource.providerProjectId,
      providerBranchId: existing.resource.providerBranchId,
      providerDatabaseName: existing.resource.providerDatabaseName,
      allowProviderCreate: false,
    },
    failProvisioning
  )
}

const databaseList = base
  .input(z.object({ projectId: z.string().uuid() }))
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const project = await authorizeProject(context.user.id, input.projectId)
    if (!project) throw e.PROJECT_NOT_FOUND()
    const resources = await db
      .select({
        id: managedDatabaseResource.id,
        name: managedDatabaseResource.name,
        environment: managedDatabaseResource.environment,
        regionId: managedDatabaseResource.regionId,
        status: managedDatabaseResource.status,
        providerDeletedAt: managedDatabaseResource.providerDeletedAt,
        recoveryExpiresAt: managedDatabaseResource.recoveryExpiresAt,
        createdAt: managedDatabaseResource.createdAt,
      })
      .from(managedDatabaseResource)
      .where(eq(managedDatabaseResource.projectId, input.projectId))
    return {
      databases: resources.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        providerDeletedAt: row.providerDeletedAt?.toISOString() ?? null,
        recoveryExpiresAt: row.recoveryExpiresAt?.toISOString() ?? null,
      })),
    }
  })

const createDatabase = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      name: z
        .string()
        .trim()
        .min(1)
        .max(48)
        .regex(/^[A-Za-z0-9][A-Za-z0-9 _-]*$/),
      environment: z.enum(["development", "staging", "production"]),
      idempotencyKey: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const project = await authorizeProject(
      context.user.id,
      input.projectId,
      true
    )
    if (!project) throw e.MANAGEMENT_REQUIRED()

    const existing = await findCreateOperation(input.idempotencyKey)
    if (existing) {
      return resumeCreateOperation(
        existing,
        input.projectId,
        context.user.id,
        () => {
          throw e.ACCESS_DENIED()
        },
        () => {
          throw e.DATABASE_PROVISIONING_FAILED()
        }
      )
    }

    const id = randomUUID()
    const operationId = randomUUID()
    const now = new Date()
    try {
      await db.transaction(async (tx) => {
        await tx.insert(managedDatabaseResource).values({
          id,
          projectId: input.projectId,
          environment: input.environment,
          name: input.name,
          regionId: serverEnv.NEON_DEFAULT_REGION,
          status: "provisioning",
          createdBy: context.user.id,
        })
        await tx.insert(managedDatabaseOperation).values({
          id: operationId,
          databaseId: id,
          type: "create",
          status: "running",
          idempotencyKey: input.idempotencyKey,
          requestedBy: context.user.id,
          createdAt: now,
          updatedAt: now,
        })
        await tx.insert(managedDatabaseAudit).values({
          id: randomUUID(),
          databaseId: id,
          actorId: context.user.id,
          action: "create",
        })
      })
    } catch (error) {
      if (!hasPostgresCode(error, "23505")) throw error
      const repeated = await findCreateOperation(input.idempotencyKey)
      if (repeated) {
        return resumeCreateOperation(
          repeated,
          input.projectId,
          context.user.id,
          () => {
            throw e.ACCESS_DENIED()
          },
          () => {
            throw e.DATABASE_PROVISIONING_FAILED()
          }
        )
      }
      throw e.DATABASE_NAME_CONFLICT()
    }

    return provisionManagedDatabase(
      {
        id,
        operationId,
        projectId: input.projectId,
        name: input.name,
        regionId: serverEnv.NEON_DEFAULT_REGION,
        providerProjectId: null,
        providerBranchId: null,
        providerDatabaseName: null,
        allowProviderCreate: true,
      },
      () => {
        throw e.DATABASE_PROVISIONING_FAILED()
      }
    )
  })

const deleteDatabase = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      idempotencyKey: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY) throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const [restoreOperation] = await db.select().from(managedDatabaseOperation)
      .where(and(
        eq(managedDatabaseOperation.databaseId, resource.id),
        eq(managedDatabaseOperation.type, "restore")
      ))
      .orderBy(desc(managedDatabaseOperation.createdAt))
      .limit(1)
    const restoreRunning =
      restoreOperation?.status === "running" && resource.status === "provisioning"
    const restoreUncertain =
      restoreOperation?.status === "needs_reconciliation" &&
      resource.status === "needs_reconciliation"
    if (restoreRunning || restoreUncertain) {
      throw e.DATABASE_OPERATION_PENDING()
    }
    if (
      resource.status === "deleted_recoverable" ||
      resource.status === "deleted"
    ) {
      return { database: safeDatabase(resource) }
    }
    if (!resource.providerProjectId) {
      await db
        .update(managedDatabaseResource)
        .set({ status: "needs_reconciliation", updatedAt: new Date() })
        .where(eq(managedDatabaseResource.id, resource.id))
      throw e.DATABASE_DELETE_FAILED()
    }

    const [existingOperation] = await db
      .select()
      .from(managedDatabaseOperation)
      .where(
        and(
          eq(managedDatabaseOperation.idempotencyKey, input.idempotencyKey),
          eq(managedDatabaseOperation.databaseId, resource.id)
        )
      )
      .limit(1)
    const operationId = existingOperation?.id ?? randomUUID()
    if (!existingOperation) {
      await db.insert(managedDatabaseOperation).values({
        id: operationId,
        databaseId: resource.id,
        type: "delete",
        status: "running",
        idempotencyKey: input.idempotencyKey,
        requestedBy: context.user.id,
      })
      await db.insert(managedDatabaseAudit).values({
        id: randomUUID(),
        databaseId: resource.id,
        actorId: context.user.id,
        action: "delete",
      })
    } else {
      if (
        existingOperation.type !== "delete" ||
        existingOperation.requestedBy !== context.user.id
      ) {
        throw e.ACCESS_DENIED()
      }
      await db
        .update(managedDatabaseOperation)
        .set({
          status: "running",
          errorCode: null,
          safeErrorSummary: null,
          updatedAt: new Date(),
        })
        .where(eq(managedDatabaseOperation.id, operationId))
    }

    await db
      .update(managedDatabaseResource)
      .set({ status: "deleting", updatedAt: new Date() })
      .where(eq(managedDatabaseResource.id, resource.id))
    try {
      const exists = await neonProjectExists(resource.providerProjectId)
      if (exists) await deleteNeonProject(resource.providerProjectId)
    } catch {
      await db
        .update(managedDatabaseOperation)
        .set({
          status: "needs_reconciliation",
          errorCode: "provider_delete_uncertain",
          safeErrorSummary:
            "The Neon project may still exist. Retry deletion to reconcile it.",
          updatedAt: new Date(),
        })
        .where(eq(managedDatabaseOperation.id, operationId))
      throw e.DATABASE_DELETE_FAILED()
    }

    const deletedAt = new Date()
    const recoveryExpiresAt = new Date(
      deletedAt.getTime() + 7 * 24 * 60 * 60 * 1000
    )
    await db
      .update(managedDatabaseResource)
      .set({
        status: "deleted_recoverable",
        providerDeletedAt: deletedAt,
        recoveryExpiresAt,
        updatedAt: deletedAt,
      })
      .where(eq(managedDatabaseResource.id, resource.id))
    await db
      .update(managedDatabaseOperation)
      .set({ status: "succeeded", updatedAt: deletedAt })
      .where(eq(managedDatabaseOperation.id, operationId))
    const [deleted] = await db
      .select()
      .from(managedDatabaseResource)
      .where(eq(managedDatabaseResource.id, resource.id))
      .limit(1)
    if (!deleted) throw e.DATABASE_DELETE_FAILED()
    return { database: safeDatabase(deleted) }
  })

const retryProvisioning = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (resource.status === "ready") {
      const [operation] = await db
        .select()
        .from(managedDatabaseOperation)
        .where(
          and(
            eq(managedDatabaseOperation.databaseId, resource.id),
            eq(managedDatabaseOperation.type, "create")
          )
        )
        .orderBy(desc(managedDatabaseOperation.createdAt))
        .limit(1)
      if (!operation) throw e.DATABASE_NOT_FOUND()
      return {
        database: safeDatabase(resource),
        operation: safeOperation(operation),
      }
    }
    if (
      resource.status !== "needs_reconciliation" &&
      resource.status !== "provisioning"
    ) {
      throw e.DATABASE_NOT_FOUND()
    }
    const [operation] = await db
      .select()
      .from(managedDatabaseOperation)
      .where(
        and(
          eq(managedDatabaseOperation.databaseId, resource.id),
          eq(managedDatabaseOperation.type, "create")
        )
      )
      .orderBy(desc(managedDatabaseOperation.createdAt))
      .limit(1)
    if (!operation) throw e.DATABASE_NOT_FOUND()
    return provisionManagedDatabase(
      {
        id: resource.id,
        operationId: operation.id,
        projectId: resource.projectId,
        name: resource.name,
        regionId: resource.regionId,
        providerProjectId: resource.providerProjectId,
        providerBranchId: resource.providerBranchId,
        providerDatabaseName: resource.providerDatabaseName,
        allowProviderCreate: false,
      },
      () => {
        throw e.DATABASE_PROVISIONING_FAILED()
      }
    )
  })

type RestorePreparation = {
  operationId: string
  operation: typeof managedDatabaseOperation.$inferSelect | null
  mayRepeatPost: boolean
}

class RestoreNeedsManualReconciliationError extends Error {}

async function expireManagedDatabaseRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  userId: string,
  idempotencyKey: string,
  operation: typeof managedDatabaseOperation.$inferSelect | undefined
) {
  const operationId = operation?.id ?? randomUUID()
  if (!operation) {
    await db.insert(managedDatabaseOperation).values({
      id: operationId, databaseId: resource.id, type: "restore", status: "failed",
      idempotencyKey, requestedBy: userId,
      errorCode: "recovery_expired", safeErrorSummary: "The Neon project recovery window has expired.",
    })
    await db.insert(managedDatabaseAudit).values({ id: randomUUID(), databaseId: resource.id, actorId: userId, action: "restore" })
  } else {
    await db.update(managedDatabaseOperation).set({
      status: "failed",
      errorCode: "recovery_expired",
      safeErrorSummary: "The Neon project recovery window has expired.",
      updatedAt: new Date(),
    }).where(eq(managedDatabaseOperation.id, operationId))
  }
  await db.update(managedDatabaseResource)
    .set({ status: "deleted", updatedAt: new Date() })
    .where(eq(managedDatabaseResource.id, resource.id))
}

async function startManagedDatabaseRestore(input: {
  resource: typeof managedDatabaseResource.$inferSelect
  userId: string
  idempotencyKey: string
  fail: {
    denied: () => never
    expired: () => never
    missing: () => never
    management: () => never
  }
}): Promise<RestorePreparation> {
  const { resource, userId, idempotencyKey, fail } = input
  const [byKey] = await db.select().from(managedDatabaseOperation)
    .where(eq(managedDatabaseOperation.idempotencyKey, idempotencyKey)).limit(1)
  if (byKey && (byKey.databaseId !== resource.id || byKey.type !== "restore" || byKey.requestedBy !== userId))
    fail.denied()
  const [latestRestore] = await db.select().from(managedDatabaseOperation)
    .where(and(eq(managedDatabaseOperation.databaseId, resource.id), eq(managedDatabaseOperation.type, "restore")))
    .orderBy(desc(managedDatabaseOperation.createdAt)).limit(1)
  if (latestRestore && latestRestore.requestedBy !== userId) fail.management()
  if (resource.status === "ready" && latestRestore) {
    return { operationId: latestRestore.id, operation: latestRestore, mayRepeatPost: false }
  }
  if (resource.status !== "deleted_recoverable" && resource.status !== "needs_reconciliation")
    fail.missing()
  if (resource.status === "needs_reconciliation" && !latestRestore) fail.missing()
  const operation = byKey ?? latestRestore
  if (!resource.recoveryExpiresAt || resource.recoveryExpiresAt.getTime() <= Date.now()) {
    await expireManagedDatabaseRestore(resource, userId, idempotencyKey, operation)
    fail.expired()
  }
  const operationId = operation?.id ?? randomUUID()
  const claimed = await db.transaction(async (tx) => {
    const [claimedResource] = await tx.update(managedDatabaseResource)
      .set({ status: "provisioning", updatedAt: new Date() })
      .where(and(
        eq(managedDatabaseResource.id, resource.id),
        eq(managedDatabaseResource.status, resource.status)
      ))
      .returning({ id: managedDatabaseResource.id })
    if (!claimedResource) return false
    if (!operation) {
      await tx.insert(managedDatabaseOperation).values({
        id: operationId, databaseId: resource.id, type: "restore", status: "running",
        idempotencyKey, requestedBy: userId,
      })
      await tx.insert(managedDatabaseAudit).values({ id: randomUUID(), databaseId: resource.id, actorId: userId, action: "restore" })
    } else {
      await tx.update(managedDatabaseOperation)
        .set({ status: "running", errorCode: null, safeErrorSummary: null, updatedAt: new Date() })
        .where(eq(managedDatabaseOperation.id, operationId))
    }
    return true
  })
  if (!claimed) fail.missing()
  return { operationId, operation: operation ?? null, mayRepeatPost: operation?.errorCode === "provider_retryable" }
}

async function verifyManagedDatabaseRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  operation: RestorePreparation
) {
  if (!resource.providerProjectId || !resource.providerBranchId)
    throw new Error("Stored Neon project metadata is incomplete")
  const exists = await neonProjectExists(resource.providerProjectId)
  let restoredBranches = exists
    ? await listNeonBranchIds(resource.providerProjectId, resource.providerBranchId)
    : null
  if (!exists && operation.operation && !operation.mayRepeatPost) {
    const state = await listRecoverableNeonProjectIds(resource.providerProjectId)
    if (!state.recoverable) {
      throw new RestoreNeedsManualReconciliationError(
        state.unavailable
          ? "Neon could not confirm the stored project recovery state"
          : "Neon does not list the stored project as recoverable"
      )
    }
  }
  if (!exists)
    restoredBranches = await recoverNeonProject(resource.providerProjectId)
  if (!restoredBranches?.includes(resource.providerBranchId))
    throw new Error("The stored Neon branch was not present after recovery")

  const credentials = await db.select().from(managedDatabaseCredential).where(and(
    eq(managedDatabaseCredential.databaseId, resource.id),
    inArray(managedDatabaseCredential.purpose, ["application", "application_unpooled"])
  ))
  const runtimeCredential = credentials.find((credential) => credential.purpose === "application")
  const migrationCredential = credentials.find((credential) => credential.purpose === "application_unpooled")
  if (!runtimeCredential || !migrationCredential) throw new Error("Stored Neon connections are incomplete")
  await Promise.all([
    listDatabaseSchemas(decryptDatabaseUri(runtimeCredential.encryptedUri)),
    listDatabaseSchemas(decryptDatabaseUri(migrationCredential.encryptedUri)),
  ])
}

async function completeManagedDatabaseRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  preparation: RestorePreparation
) {
  const completedAt = new Date()
  await db.update(managedDatabaseResource).set({
    status: "ready", providerDeletedAt: null, recoveryExpiresAt: null, updatedAt: completedAt,
  }).where(eq(managedDatabaseResource.id, resource.id))
  await db.update(managedDatabaseOperation).set({
    status: "succeeded", errorCode: null, safeErrorSummary: null, updatedAt: completedAt,
  }).where(eq(managedDatabaseOperation.id, preparation.operationId))
  const [ready] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, resource.id)).limit(1)
  const [completed] = await db.select().from(managedDatabaseOperation).where(eq(managedDatabaseOperation.id, preparation.operationId)).limit(1)
  if (!ready || !completed) throw new Error("Managed database restore completion could not be recorded")
  return { database: safeDatabase(ready), operation: safeOperation(completed) }
}

async function recordManagedDatabaseRestoreFailure(
  resource: typeof managedDatabaseResource.$inferSelect,
  preparation: RestorePreparation,
  error: unknown
) {
  const retryable = error instanceof NeonApiError && (error.status === 423 || error.status === 503)
  const manualReconciliation = error instanceof RestoreNeedsManualReconciliationError
  const errorCode = retryable
    ? "provider_retryable"
    : manualReconciliation
      ? "manual_reconciliation"
      : "restore_needs_reconciliation"
  const safeErrorSummary = retryable
    ? "Neon is temporarily busy. Retry to continue recovery."
    : manualReconciliation
      ? "Neon could not confirm that the stored project is still recoverable. Check this exact project in Neon before retrying."
      : "Recovery could not be verified. DS will check the existing Neon project before another attempt."
  await db.update(managedDatabaseResource)
    .set({ status: "needs_reconciliation", updatedAt: new Date() })
    .where(eq(managedDatabaseResource.id, resource.id))
  await db.update(managedDatabaseOperation).set({
    status: "needs_reconciliation", errorCode, safeErrorSummary, updatedAt: new Date(),
  }).where(eq(managedDatabaseOperation.id, preparation.operationId))
}

const restoreDatabase = base
  .input(z.object({
    projectId: z.string().uuid(),
    databaseId: z.string().uuid(),
    idempotencyKey: z.string().uuid(),
  }))
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    if (!serverEnv.NEON_API_KEY || !serverEnv.NEON_DATABASE_ENCRYPTION_KEY)
      throw e.DATABASES_NOT_CONFIGURED()
    const resource = await authorizeDatabase(context.user.id, input.projectId, input.databaseId, true)
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (!resource.providerProjectId || !resource.providerBranchId) throw e.DATABASE_RESTORE_FAILED()
    const preparation = await startManagedDatabaseRestore({
      resource,
      userId: context.user.id,
      idempotencyKey: input.idempotencyKey,
      fail: {
        denied: () => { throw e.ACCESS_DENIED() },
        expired: () => { throw e.RECOVERY_EXPIRED() },
        missing: () => { throw e.DATABASE_NOT_FOUND() },
        management: () => { throw e.MANAGEMENT_REQUIRED() },
      },
    })
    if (preparation.operation?.status === "succeeded" || resource.status === "ready") {
      if (!preparation.operation) throw e.DATABASE_RESTORE_FAILED()
      return { database: safeDatabase(resource), operation: safeOperation(preparation.operation) }
    }

    try {
      await verifyManagedDatabaseRestore(resource, preparation)
      return await completeManagedDatabaseRestore(resource, preparation)
    } catch (error) {
      await recordManagedDatabaseRestoreFailure(resource, preparation, error)
      throw e.DATABASE_RESTORE_FAILED()
    }
  })

const getDatabase = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    const [latestOperation] = await db.select({
      type: managedDatabaseOperation.type,
      errorCode: managedDatabaseOperation.errorCode,
    })
      .from(managedDatabaseOperation)
      .where(eq(managedDatabaseOperation.databaseId, resource.id))
      .orderBy(desc(managedDatabaseOperation.createdAt))
      .limit(1)
    return {
      database: {
        ...safeDatabase(resource),
        latestOperationType: latestOperation?.type ?? null,
        latestOperationErrorCode: latestOperation?.errorCode ?? null,
      },
    }
  })

const revealConnection = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    const [credential] = await db
      .select()
      .from(managedDatabaseCredential)
      .where(
        and(
          eq(managedDatabaseCredential.databaseId, input.databaseId),
          eq(managedDatabaseCredential.purpose, "application")
        )
      )
      .limit(1)
    if (!credential) throw e.DATABASE_NOT_FOUND()
    const [ownerCredential] = await db.select().from(managedDatabaseCredential).where(and(
      eq(managedDatabaseCredential.databaseId, input.databaseId),
      eq(managedDatabaseCredential.purpose, "owner")
    )).limit(1)
    if (!ownerCredential) throw e.DATABASE_NOT_FOUND()
    await grantMigrationPrivileges(
      decryptDatabaseUri(ownerCredential.encryptedUri),
      resource.providerDatabaseName ?? "neondb",
      credential.roleName
    )
    let [directCredential] = await db
      .select()
      .from(managedDatabaseCredential)
      .where(and(
        eq(managedDatabaseCredential.databaseId, input.databaseId),
        eq(managedDatabaseCredential.purpose, "application_unpooled")
      ))
      .limit(1)
    if (!directCredential && resource.providerProjectId && resource.providerBranchId && resource.providerDatabaseName) {
      const uri = await retrieveDirectNeonUri({
        projectId: resource.providerProjectId,
        branchId: resource.providerBranchId,
        databaseName: resource.providerDatabaseName,
        roleName: credential.roleName,
        pooledUri: decryptDatabaseUri(credential.encryptedUri),
      })
      const [stored] = await db.insert(managedDatabaseCredential).values({
        id: randomUUID(), databaseId: input.databaseId, purpose: "application_unpooled",
        roleName: credential.roleName, encryptedUri: encryptDatabaseUri(uri),
      }).onConflictDoUpdate({
        target: [managedDatabaseCredential.databaseId, managedDatabaseCredential.purpose],
        set: { roleName: credential.roleName, encryptedUri: encryptDatabaseUri(uri) },
      }).returning()
      directCredential = stored
    }
    await db.insert(managedDatabaseAudit).values({
      id: randomUUID(),
      databaseId: input.databaseId,
      actorId: context.user.id,
      action: "connection.reveal",
    })
    return {
      runtime: { variableName: "DATABASE_URL", uri: decryptDatabaseUri(credential.encryptedUri) },
      migration: directCredential
        ? { variableName: "DATABASE_URL_UNPOOLED", uri: decryptDatabaseUri(directCredential.encryptedUri) }
        : null,
    }
  })

const listSchemas = base
  .input(
    z.object({ projectId: z.string().uuid(), databaseId: z.string().uuid() })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    const uri = await viewerUri(input.databaseId)
    return { schemas: await listDatabaseSchemas(uri) }
  })

const listTables = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      schema: z.string().min(1).max(63),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    return {
      tables: await listDatabaseTables(
        await viewerUri(input.databaseId),
        input.schema
      ),
    }
  })

const selectRows = base
  .input(
    z.object({
      projectId: z.string().uuid(),
      databaseId: z.string().uuid(),
      schema: z.string().min(1).max(63),
      table: z.string().min(1).max(63),
    })
  )
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const resource = await authorizeDatabase(
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    if (resource.status !== "ready") throw e.DATABASE_NOT_FOUND()
    return await selectDatabaseRows(
      await viewerUri(input.databaseId),
      input.schema,
      input.table
    )
  })

async function viewerUri(databaseId: string) {
  const [credential] = await db
    .select()
    .from(managedDatabaseCredential)
    .where(
      and(
        eq(managedDatabaseCredential.databaseId, databaseId),
        eq(managedDatabaseCredential.purpose, "viewer")
      )
    )
    .limit(1)
  if (!credential) throw new Error("Viewer connection unavailable")
  return decryptDatabaseUri(credential.encryptedUri)
}

function safeDatabase(resource: typeof managedDatabaseResource.$inferSelect) {
  return {
    id: resource.id,
    projectId: resource.projectId,
    name: resource.name,
    environment: resource.environment,
    regionId: resource.regionId,
    status: resource.status,
    createdAt: resource.createdAt.toISOString(),
    providerDeletedAt: resource.providerDeletedAt?.toISOString() ?? null,
    recoveryExpiresAt: resource.recoveryExpiresAt?.toISOString() ?? null,
    canDelete: Boolean(resource.providerProjectId),
  }
}

function safeOperation(
  operation: typeof managedDatabaseOperation.$inferSelect
) {
  return {
    id: operation.id,
    databaseId: operation.databaseId,
    type: operation.type,
    status: operation.status,
    errorCode: operation.errorCode,
    safeErrorSummary: operation.safeErrorSummary,
  }
}

export const managedDatabasesRouter = {
  list: databaseList,
  create: createDatabase,
  retry: retryProvisioning,
  delete: deleteDatabase,
  restore: restoreDatabase,
  get: getDatabase,
  revealConnection,
  listSchemas,
  listTables,
  selectRows,
}

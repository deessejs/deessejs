import { randomUUID } from "node:crypto"
import { and, desc, eq, inArray, isNull, lt } from "drizzle-orm"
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
  listDatabaseTables,
  neonProjectExists,
  recoverNeonProject,
  selectDatabaseRows,
} from "../../adapters/managed-databases/neon.js"
import {
  decryptDatabaseUri,
  encryptDatabaseUri,
} from "../../adapters/managed-databases/secrets.js"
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
  claimUpdatedAt: Date
  recoveryExpired: boolean
}

class RestoreNeedsManualReconciliationError extends Error {}
class RestoreExpiredUncertainError extends RestoreNeedsManualReconciliationError {}
class RestoreClaimLostError extends Error {}

const MANAGED_DATABASE_RESTORE_LEASE_MS = 5 * 60 * 1000

function restorePostMayHaveBeenSubmitted(
  operation: typeof managedDatabaseOperation.$inferSelect | undefined
) {
  return operation !== undefined && operation.errorCode !== "restore_claimed"
}

function isManagedDatabaseRecoveryExpired(
  resource: typeof managedDatabaseResource.$inferSelect
) {
  return resource.recoveryExpiresAt === null || resource.recoveryExpiresAt.getTime() <= Date.now()
}

async function expireManagedDatabaseRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  userId: string,
  idempotencyKey: string,
  operation: typeof managedDatabaseOperation.$inferSelect | undefined
) {
  const operationId = operation?.id ?? randomUUID()
  try {
    return await db.transaction(async (tx) => {
      const expiredAt = new Date()
      const expiry = resource.recoveryExpiresAt === null
        ? isNull(managedDatabaseResource.recoveryExpiresAt)
        : eq(managedDatabaseResource.recoveryExpiresAt, resource.recoveryExpiresAt)
      const [expiredResource] = await tx.update(managedDatabaseResource)
        .set({ status: "deleted", updatedAt: expiredAt })
        .where(and(
          eq(managedDatabaseResource.id, resource.id),
          eq(managedDatabaseResource.status, resource.status),
          expiry
        ))
        .returning({ id: managedDatabaseResource.id })
      if (!expiredResource) return false

      if (operation) {
        const [expiredOperation] = await tx.update(managedDatabaseOperation).set({
          status: "failed",
          errorCode: "recovery_expired",
          safeErrorSummary: "The Neon project recovery window has expired.",
          updatedAt: expiredAt,
        }).where(and(
          eq(managedDatabaseOperation.id, operationId),
          eq(managedDatabaseOperation.status, operation.status),
          eq(managedDatabaseOperation.updatedAt, operation.updatedAt)
        )).returning({ id: managedDatabaseOperation.id })
        if (!expiredOperation) throw new RestoreClaimLostError("The restore operation changed before expiry")
      } else {
        await tx.insert(managedDatabaseOperation).values({
          id: operationId, databaseId: resource.id, type: "restore", status: "failed",
          idempotencyKey, requestedBy: userId, errorCode: "recovery_expired",
          safeErrorSummary: "The Neon project recovery window has expired.",
          createdAt: expiredAt, updatedAt: expiredAt,
        })
        await tx.insert(managedDatabaseAudit).values({
          id: randomUUID(), databaseId: resource.id, actorId: userId, action: "restore",
        })
      }
      return true
    })
  } catch (error) {
    if (error instanceof RestoreClaimLostError) return false
    throw error
  }
}

async function abandonStaleManagedDatabaseRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  operation: typeof managedDatabaseOperation.$inferSelect,
  staleBefore: Date
) {
  return db.transaction(async (tx) => {
    const wasSubmitted = operation.errorCode !== "restore_claimed"
    const [abandoned] = await tx.update(managedDatabaseOperation).set({
      status: "needs_reconciliation",
      errorCode: wasSubmitted ? "restore_post_uncertain" : "restore_claimed",
      safeErrorSummary: wasSubmitted
        ? "The restore request may have been submitted. DS will check the existing Neon project without repeating the request."
        : "The restore claim expired before submission. DS will recheck the existing Neon project before continuing.",
      updatedAt: new Date(),
    }).where(and(
      eq(managedDatabaseOperation.id, operation.id),
      eq(managedDatabaseOperation.status, "running"),
      lt(managedDatabaseOperation.updatedAt, staleBefore)
    )).returning({ id: managedDatabaseOperation.id })
    if (!abandoned) return false
    const [released] = await tx.update(managedDatabaseResource)
      .set({ status: "needs_reconciliation", updatedAt: new Date() })
      .where(and(
        eq(managedDatabaseResource.id, resource.id),
        eq(managedDatabaseResource.status, "provisioning")
      ))
      .returning({ id: managedDatabaseResource.id })
    if (!released) throw new Error("Could not release the abandoned restore claim")
    return true
  })
}

async function recoverAbandonedRestoreLease(
  resource: typeof managedDatabaseResource.$inferSelect,
  operation: typeof managedDatabaseOperation.$inferSelect,
  failPending: () => never
) {
  const staleBefore = new Date(Date.now() - MANAGED_DATABASE_RESTORE_LEASE_MS)
  if (operation.updatedAt >= staleBefore) return failPending()
  const abandoned = await abandonStaleManagedDatabaseRestore(resource, operation, staleBefore)
  if (!abandoned) return failPending()
  const [refreshedResource] = await db.select().from(managedDatabaseResource)
    .where(eq(managedDatabaseResource.id, resource.id)).limit(1)
  const [refreshedOperation] = await db.select().from(managedDatabaseOperation)
    .where(eq(managedDatabaseOperation.id, operation.id)).limit(1)
  return {
    resource: refreshedResource ?? failPending(),
    operation: refreshedOperation ?? failPending(),
  }
}

async function reconcileProvisioningRestore(
  resource: typeof managedDatabaseResource.$inferSelect,
  operation: typeof managedDatabaseOperation.$inferSelect | undefined,
  failPending: () => never
) {
  if (resource.status !== "provisioning") return { resource, operation }
  const runningRestore = operation?.status === "running" ? operation : failPending()
  return recoverAbandonedRestoreLease(resource, runningRestore, failPending)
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
    pending: () => never
  }
}): Promise<RestorePreparation> {
  const { userId, idempotencyKey, fail } = input
  let currentResource = input.resource
  const [byKey] = await db.select().from(managedDatabaseOperation)
    .where(eq(managedDatabaseOperation.idempotencyKey, idempotencyKey)).limit(1)
  if (byKey && (byKey.databaseId !== currentResource.id || byKey.type !== "restore" || byKey.requestedBy !== userId))
    fail.denied()
  let [latestRestore] = await db.select().from(managedDatabaseOperation)
    .where(and(eq(managedDatabaseOperation.databaseId, currentResource.id), eq(managedDatabaseOperation.type, "restore")))
    .orderBy(desc(managedDatabaseOperation.createdAt)).limit(1)
  if (latestRestore && latestRestore.requestedBy !== userId) fail.management()
  const reconciled = await reconcileProvisioningRestore(currentResource, latestRestore, fail.pending)
  currentResource = reconciled.resource
  latestRestore = reconciled.operation
  if (currentResource.status === "ready" && latestRestore) {
    return {
      operationId: latestRestore.id,
      operation: latestRestore,
      claimUpdatedAt: latestRestore.updatedAt,
      recoveryExpired: false,
    }
  }
  if (currentResource.status !== "deleted_recoverable" && currentResource.status !== "needs_reconciliation")
    fail.missing()
  if (currentResource.status === "needs_reconciliation" && !latestRestore) fail.missing()
  const operation = byKey ?? latestRestore
  const recoveryExpired = isManagedDatabaseRecoveryExpired(currentResource)
  if (recoveryExpired && !restorePostMayHaveBeenSubmitted(operation)) {
    const expired = await expireManagedDatabaseRestore(currentResource, userId, idempotencyKey, operation)
    if (!expired) fail.pending()
    fail.expired()
  }
  const operationId = operation?.id ?? randomUUID()
  const claimUpdatedAt = new Date()
  const claimed = await db.transaction(async (tx) => {
    const [claimedResource] = await tx.update(managedDatabaseResource)
      .set({ status: "provisioning", updatedAt: claimUpdatedAt })
      .where(and(
        eq(managedDatabaseResource.id, currentResource.id),
        eq(managedDatabaseResource.status, currentResource.status)
      ))
      .returning({ id: managedDatabaseResource.id })
    if (!claimedResource) return false
    if (!operation) {
      await tx.insert(managedDatabaseOperation).values({
        id: operationId, databaseId: currentResource.id, type: "restore", status: "running",
        idempotencyKey, requestedBy: userId, errorCode: "restore_claimed",
        createdAt: claimUpdatedAt, updatedAt: claimUpdatedAt,
      })
      await tx.insert(managedDatabaseAudit).values({ id: randomUUID(), databaseId: currentResource.id, actorId: userId, action: "restore" })
    } else {
      await tx.update(managedDatabaseOperation)
        .set({ status: "running", safeErrorSummary: null, updatedAt: claimUpdatedAt })
        .where(eq(managedDatabaseOperation.id, operationId))
    }
    return true
  })
  if (!claimed) fail.missing()
  return { operationId, operation: operation ?? null, claimUpdatedAt, recoveryExpired }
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
  if (!exists && operation.recoveryExpired) {
    throw new RestoreExpiredUncertainError(
      "The recovery window expired and Neon did not confirm the stored project is active"
    )
  }
  if (
    !exists &&
    operation.operation &&
    !["restore_claimed", "provider_retryable"].includes(
      operation.operation.errorCode ?? ""
    )
  ) {
    throw new RestoreNeedsManualReconciliationError(
      "Neon did not confirm the stored project is active after an uncertain recovery request"
    )
  }
  if (!exists) {
    const [postStarted] = await db.update(managedDatabaseOperation).set({
      errorCode: "restore_post_started",
      safeErrorSummary: null,
      updatedAt: new Date(),
    }).where(and(
      eq(managedDatabaseOperation.id, operation.operationId),
      eq(managedDatabaseOperation.status, "running"),
      eq(managedDatabaseOperation.updatedAt, operation.claimUpdatedAt)
    )).returning({ id: managedDatabaseOperation.id, updatedAt: managedDatabaseOperation.updatedAt })
    if (!postStarted) {
      throw new RestoreClaimLostError("The restore claim changed before recovery could be submitted")
    }
    operation.claimUpdatedAt = postStarted.updatedAt
    restoredBranches = await recoverNeonProject(resource.providerProjectId)
  }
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
  const completed = await db.transaction(async (tx) => {
    const [operation] = await tx.update(managedDatabaseOperation).set({
      status: "succeeded", errorCode: null, safeErrorSummary: null, updatedAt: completedAt,
    }).where(and(
      eq(managedDatabaseOperation.id, preparation.operationId),
      eq(managedDatabaseOperation.status, "running"),
      eq(managedDatabaseOperation.updatedAt, preparation.claimUpdatedAt)
    )).returning()
    if (!operation) return null
    const [ready] = await tx.update(managedDatabaseResource).set({
      status: "ready", providerDeletedAt: null, recoveryExpiresAt: null, updatedAt: completedAt,
    }).where(and(
      eq(managedDatabaseResource.id, resource.id),
      eq(managedDatabaseResource.status, "provisioning")
    )).returning()
    if (!ready) throw new RestoreClaimLostError("The restore resource changed before completion")
    return { database: ready, operation }
  })
  if (!completed) return null
  return {
    database: safeDatabase(completed.database),
    operation: safeOperation(completed.operation),
  }
}

async function recordManagedDatabaseRestoreFailure(
  resource: typeof managedDatabaseResource.$inferSelect,
  preparation: RestorePreparation,
  error: unknown
) {
  const retryable = error instanceof NeonApiError && (error.status === 423 || error.status === 503)
  const expiredUncertain = error instanceof RestoreExpiredUncertainError
  const manualReconciliation = error instanceof RestoreNeedsManualReconciliationError
  const errorCode = retryable
    ? "provider_retryable"
    : expiredUncertain
      ? "recovery_expired_uncertain"
    : manualReconciliation
      ? "manual_reconciliation"
      : "restore_needs_reconciliation"
  const safeErrorSummary = retryable
    ? "Neon is temporarily busy. Retry to continue recovery."
    : expiredUncertain
      ? "The recovery window expired and the mapped project is not active. Contact support to reconcile the existing project."
    : manualReconciliation
      ? "Neon could not confirm that the stored project is still recoverable. Check this exact project in Neon before retrying."
      : "Recovery could not be verified. DS will check the existing Neon project before another attempt."
  return db.transaction(async (tx) => {
    const failedAt = new Date()
    const [operation] = await tx.update(managedDatabaseOperation).set({
      status: "needs_reconciliation", errorCode, safeErrorSummary, updatedAt: failedAt,
    }).where(and(
      eq(managedDatabaseOperation.id, preparation.operationId),
      eq(managedDatabaseOperation.status, "running"),
      eq(managedDatabaseOperation.updatedAt, preparation.claimUpdatedAt)
    )).returning({ id: managedDatabaseOperation.id })
    if (!operation) return false
    const [released] = await tx.update(managedDatabaseResource)
      .set({ status: "needs_reconciliation", updatedAt: failedAt })
      .where(and(
        eq(managedDatabaseResource.id, resource.id),
        eq(managedDatabaseResource.status, "provisioning")
      ))
      .returning({ id: managedDatabaseResource.id })
    if (!released) throw new RestoreClaimLostError("The restore resource changed before failure was recorded")
    return true
  })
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
        pending: () => { throw e.DATABASE_OPERATION_PENDING() },
      },
    })
    if (preparation.operation?.status === "succeeded" || resource.status === "ready") {
      if (!preparation.operation) throw e.DATABASE_RESTORE_FAILED()
      return { database: safeDatabase(resource), operation: safeOperation(preparation.operation) }
    }

    try {
      await verifyManagedDatabaseRestore(resource, preparation)
      const completed = await completeManagedDatabaseRestore(resource, preparation)
      if (!completed) throw new RestoreClaimLostError("The restore claim is no longer current")
      return completed
    } catch (error) {
      if (error instanceof RestoreClaimLostError) throw e.DATABASE_OPERATION_PENDING()
      const recorded = await recordManagedDatabaseRestoreFailure(resource, preparation, error)
      if (!recorded) throw e.DATABASE_OPERATION_PENDING()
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
      page: z.number().int().min(0).max(100_000).default(0),
      pageSize: z.union([z.literal(25), z.literal(50), z.literal(100)]).default(50),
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
      input.table,
      input.page,
      input.pageSize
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

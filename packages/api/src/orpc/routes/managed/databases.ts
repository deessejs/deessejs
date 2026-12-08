import { randomUUID } from "node:crypto"
import { z } from "zod"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { serverEnv } from "@workspace/env/server"

import {
  grantMigrationPrivileges,
  retrieveDirectNeonUri,
  listDatabaseSchemas,
  listDatabaseTables,
  selectDatabaseRows,
  findManagedDatabaseProjectAccess,
  findManagedDatabaseResource as getManagedDatabaseResource,
  listManagedDatabaseResources,
  findManagedDatabaseCreateOperation,
  findLatestManagedDatabaseOperation,
  createManagedDatabaseIntent,
  findManagedDatabaseCredential,
  upsertManagedDatabaseCredential,
  recordManagedDatabaseAudit,
  provisionManagedDatabase as provisionManagedDatabaseUseCase,
  deleteManagedDatabase as deleteManagedDatabaseUseCase,
  restoreManagedDatabase as restoreManagedDatabaseUseCase,
  latestManagedDatabaseOperationSummary,
  type ManagedDatabaseOperation,
  type ManagedDatabaseResource,
} from "@workspace/core/managed-databases"
import {
  decryptDatabaseUri,
  encryptDatabaseUri,
} from "@workspace/core/managed-databases"
import { base } from "../../base.js"
import { authGuard } from "../../auth-middleware.js"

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
  return findManagedDatabaseProjectAccess({ userId, projectId })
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
  return getManagedDatabaseResource({ databaseId, projectId })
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
  const result = await provisionManagedDatabaseUseCase(input)
  if (result.kind !== "ready") fail()
  return {
    database: safeDatabase(result.resource),
    operation: safeOperation(result.operation),
  }
}

async function findCreateOperation(idempotencyKey: string) {
  return findManagedDatabaseCreateOperation(idempotencyKey)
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
    const resources = await listManagedDatabaseResources(input.projectId)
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
      await createManagedDatabaseIntent({
        resource: {
          id,
          projectId: input.projectId,
          environment: input.environment,
          name: input.name,
          regionId: serverEnv.NEON_DEFAULT_REGION,
          status: "provisioning",
          createdBy: context.user.id,
        },
        operation: {
          id: operationId,
          databaseId: id,
          type: "create",
          status: "running",
          idempotencyKey: input.idempotencyKey,
          requestedBy: context.user.id,
          createdAt: now,
          updatedAt: now,
        },
        audit: {
          id: randomUUID(),
          databaseId: id,
          actorId: context.user.id,
          action: "create",
        },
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
    const result = await deleteManagedDatabaseUseCase({
      resource,
      userId: context.user.id,
      idempotencyKey: input.idempotencyKey,
    })
    if (result.kind === "pending") throw e.DATABASE_OPERATION_PENDING()
    if (result.kind === "access-denied") throw e.ACCESS_DENIED()
    if (result.kind === "failed") throw e.DATABASE_DELETE_FAILED()
    return { database: safeDatabase(result.resource) }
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
      const operation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "create" })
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
    const operation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "create" })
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
    const result = await restoreManagedDatabaseUseCase({
      resource,
      userId: context.user.id,
      idempotencyKey: input.idempotencyKey,
    })
    if (result.kind === "denied") throw e.ACCESS_DENIED()
    if (result.kind === "expired") throw e.RECOVERY_EXPIRED()
    if (result.kind === "failed") throw e.DATABASE_RESTORE_FAILED()
    if (result.kind === "management") throw e.MANAGEMENT_REQUIRED()
    if (result.kind === "missing") throw e.DATABASE_NOT_FOUND()
    if (result.kind === "pending") throw e.DATABASE_OPERATION_PENDING()
    if (result.kind !== "restored") throw e.DATABASE_RESTORE_FAILED()
    return {
      database: safeDatabase(result.resource),
      operation: safeOperation(result.operation),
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
    const latestOperation = await latestManagedDatabaseOperationSummary(resource.id)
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
    const credential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "application" })
    if (!credential) throw e.DATABASE_NOT_FOUND()
    const ownerCredential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "owner" })
    if (!ownerCredential) throw e.DATABASE_NOT_FOUND()
    await grantMigrationPrivileges(
      decryptDatabaseUri(ownerCredential.encryptedUri),
      resource.providerDatabaseName ?? "neondb",
      credential.roleName
    )
    let directCredential = await findManagedDatabaseCredential({ databaseId: input.databaseId, purpose: "application_unpooled" })
    if (!directCredential && resource.providerProjectId && resource.providerBranchId && resource.providerDatabaseName) {
      const uri = await retrieveDirectNeonUri({
        projectId: resource.providerProjectId,
        branchId: resource.providerBranchId,
        databaseName: resource.providerDatabaseName,
        roleName: credential.roleName,
        pooledUri: decryptDatabaseUri(credential.encryptedUri),
      })
      const stored = await upsertManagedDatabaseCredential({
        id: randomUUID(), databaseId: input.databaseId, purpose: "application_unpooled",
        roleName: credential.roleName, encryptedUri: encryptDatabaseUri(uri),
      })
      directCredential = stored
    }
    await recordManagedDatabaseAudit({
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
  const credential = await findManagedDatabaseCredential({ databaseId, purpose: "viewer" })
  if (!credential) throw new Error("Viewer connection unavailable")
  return decryptDatabaseUri(credential.encryptedUri)
}

function safeDatabase(resource: ManagedDatabaseResource) {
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
  operation: ManagedDatabaseOperation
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

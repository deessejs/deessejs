import { z } from "zod"
import { serverEnv } from "@workspace/env/server"

import type { CoreClient } from "@workspace/core/client"
import type {
  ManagedDatabaseOperation,
  ManagedDatabaseResource,
} from "@workspace/core/managed-databases"
import { createProjectUnavailableToCallerError } from "@workspace/core/errors"
import { base } from "../../base.js"
import { authGuard } from "../../middleware/auth-middleware.js"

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

async function authorizeProject(
  core: CoreClient,
  userId: string,
  projectId: string,
  requireManager = false
) {
  const result = await core.managedDatabases.authorizeManagedDatabaseProject({ userId, projectId, requireManager })
  return result.kind === "authorized" ? result.project : null
}

async function authorizeDatabase(
  core: CoreClient,
  userId: string,
  projectId: string,
  databaseId: string,
  requireManager = false
) {
  return core.managedDatabases.getManagedDatabaseForCaller({ userId, projectId, databaseId, requireManager })
}

const databaseList = base
  .input(z.object({ projectId: z.string().uuid() }))
  .errors(errors)
  .use(authGuard)
  .handler(async ({ context, input, errors: e }) => {
    const result = await context.core.managedDatabases.listManagedDatabasesForCaller({
      userId: context.user.id,
      projectId: input.projectId,
    })
    if (result.kind !== "listed") {
      throw createProjectUnavailableToCallerError("Project not found.")
    }
    return {
      databases: result.resources.map((row) => ({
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
      context.core,
      context.user.id,
      input.projectId,
      true
    )
    if (!project) throw e.MANAGEMENT_REQUIRED()

    const creation = await context.core.managedDatabases.createManagedDatabase({
      projectId: input.projectId,
      environment: input.environment,
      name: input.name,
      regionId: serverEnv.NEON_DEFAULT_REGION,
      userId: context.user.id,
      idempotencyKey: input.idempotencyKey,
    })
    if (creation.kind === "forbidden") throw e.ACCESS_DENIED()
    if (creation.kind === "name-conflict") throw e.DATABASE_NAME_CONFLICT()
    if (creation.kind === "provisioning-failed") throw e.DATABASE_PROVISIONING_FAILED()
    return { database: safeDatabase(creation.resource), operation: safeOperation(creation.operation) }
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const result = await context.core.managedDatabases.deleteManagedDatabase({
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const result = await context.core.managedDatabases.retryManagedDatabaseProvisioning({ resource })
    if (result.kind === "not-retryable" || result.kind === "missing-operation" || result.kind === "missing-resource") throw e.DATABASE_NOT_FOUND()
    if (result.kind === "failed") throw e.DATABASE_PROVISIONING_FAILED()
    return { database: safeDatabase(result.resource), operation: safeOperation(result.operation) }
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
    const resource = await authorizeDatabase(context.core, context.user.id, input.projectId, input.databaseId, true)
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const result = await context.core.managedDatabases.restoreManagedDatabase({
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
    const overview = await context.core.managedDatabases.getManagedDatabaseOverviewForCaller({
      userId: context.user.id,
      projectId: input.projectId,
      databaseId: input.databaseId,
    })
    if (!overview) throw e.DATABASE_NOT_FOUND()
    return {
      database: {
        ...safeDatabase(overview.resource),
        latestOperationType: overview.latestOperation?.type ?? null,
        latestOperationErrorCode: overview.latestOperation?.errorCode ?? null,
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId,
      true
    )
    if (!resource) throw e.MANAGEMENT_REQUIRED()
    const result = await context.core.managedDatabases.revealManagedDatabaseConnection({ resource, userId: context.user.id })
    if (result.kind === "not-ready" || result.kind === "missing-credential") throw e.DATABASE_NOT_FOUND()
    return {
      runtime: { variableName: "DATABASE_URL", uri: result.runtimeUri },
      migration: result.migrationUri
        ? { variableName: "DATABASE_URL_UNPOOLED", uri: result.migrationUri }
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    const result = await context.core.managedDatabases.inspectManagedDatabaseSchemas({ resource })
    if (result.kind === "not-ready") throw e.DATABASE_NOT_FOUND()
    return { schemas: result.schemas }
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    const result = await context.core.managedDatabases.inspectManagedDatabaseTables({ resource, schema: input.schema })
    if (result.kind === "not-ready") throw e.DATABASE_NOT_FOUND()
    return { tables: result.tables }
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
      context.core,
      context.user.id,
      input.projectId,
      input.databaseId
    )
    if (!resource) throw e.DATABASE_NOT_FOUND()
    const result = await context.core.managedDatabases.inspectManagedDatabaseRows({
      resource,
      schema: input.schema,
      table: input.table,
      page: input.page,
      pageSize: input.pageSize,
    })
    if (result.kind === "not-ready") throw e.DATABASE_NOT_FOUND()
    return result.result
  })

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

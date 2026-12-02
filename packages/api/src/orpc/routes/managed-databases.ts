import { randomUUID } from "node:crypto"
import { and, eq } from "drizzle-orm"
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
  listDatabaseSchemas,
  listDatabaseTables,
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
      "The database could not be provisioned. Check its operation status before retrying.",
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
        createdAt: managedDatabaseResource.createdAt,
      })
      .from(managedDatabaseResource)
      .where(eq(managedDatabaseResource.projectId, input.projectId))
    return {
      databases: resources.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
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

    const existing = await db
      .select({
        operation: managedDatabaseOperation,
        resource: managedDatabaseResource,
      })
      .from(managedDatabaseOperation)
      .innerJoin(
        managedDatabaseResource,
        eq(managedDatabaseOperation.databaseId, managedDatabaseResource.id)
      )
      .where(eq(managedDatabaseOperation.idempotencyKey, input.idempotencyKey))
      .limit(1)
    if (existing[0]) {
      if (
        existing[0].resource.projectId !== input.projectId ||
        existing[0].operation.requestedBy !== context.user.id
      )
        throw e.ACCESS_DENIED()
      return {
        database: safeDatabase(existing[0].resource),
        operation: safeOperation(existing[0].operation),
      }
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
      const repeated = await db
        .select({
          operation: managedDatabaseOperation,
          resource: managedDatabaseResource,
        })
        .from(managedDatabaseOperation)
        .innerJoin(
          managedDatabaseResource,
          eq(managedDatabaseOperation.databaseId, managedDatabaseResource.id)
        )
        .where(
          eq(managedDatabaseOperation.idempotencyKey, input.idempotencyKey)
        )
        .limit(1)
      if (repeated[0]) {
        if (
          repeated[0].resource.projectId !== input.projectId ||
          repeated[0].operation.requestedBy !== context.user.id
        ) {
          throw e.ACCESS_DENIED()
        }
        return {
          database: safeDatabase(repeated[0].resource),
          operation: safeOperation(repeated[0].operation),
        }
      }
      throw e.DATABASE_NAME_CONFLICT()
    }

    try {
      const result = await provisionNeonDatabase({
        name: input.name,
        regionId: serverEnv.NEON_DEFAULT_REGION,
        resourceId: id,
        onProjectCreated: async (created) => {
          await db
            .update(managedDatabaseResource)
            .set({
              providerProjectId: created.projectId,
              providerBranchId: created.branchId,
              providerDatabaseName: created.databaseName,
              updatedAt: new Date(),
            })
            .where(eq(managedDatabaseResource.id, id))
          if (created.operationId) {
            await db
              .update(managedDatabaseOperation)
              .set({
                providerOperationId: created.operationId,
                updatedAt: new Date(),
              })
              .where(eq(managedDatabaseOperation.id, operationId))
          }
        },
      })
      await db.insert(managedDatabaseCredential).values([
        {
          id: randomUUID(),
          databaseId: id,
          purpose: "owner",
          roleName: "provider-owner",
          encryptedUri: encryptDatabaseUri(result.ownerUri),
        },
        {
          id: randomUUID(),
          databaseId: id,
          purpose: "application",
          roleName: result.appRole,
          encryptedUri: encryptDatabaseUri(result.appUri),
        },
        {
          id: randomUUID(),
          databaseId: id,
          purpose: "viewer",
          roleName: result.viewerRole,
          encryptedUri: encryptDatabaseUri(result.viewerUri),
        },
      ])
      await db
        .update(managedDatabaseResource)
        .set({ status: "ready", updatedAt: new Date() })
        .where(eq(managedDatabaseResource.id, id))
      await db
        .update(managedDatabaseOperation)
        .set({ status: "succeeded", updatedAt: new Date() })
        .where(eq(managedDatabaseOperation.id, operationId))
    } catch {
      await db
        .update(managedDatabaseResource)
        .set({ status: "needs_reconciliation", updatedAt: new Date() })
        .where(eq(managedDatabaseResource.id, id))
      await db
        .update(managedDatabaseOperation)
        .set({
          status: "needs_reconciliation",
          errorCode: "provisioning_uncertain",
          safeErrorSummary:
            "Provisioning did not finish. Contact support before retrying.",
          updatedAt: new Date(),
        })
        .where(eq(managedDatabaseOperation.id, operationId))
      throw e.DATABASE_PROVISIONING_FAILED()
    }

    const [resource] = await db
      .select()
      .from(managedDatabaseResource)
      .where(eq(managedDatabaseResource.id, id))
      .limit(1)
    const [operation] = await db
      .select()
      .from(managedDatabaseOperation)
      .where(eq(managedDatabaseOperation.id, operationId))
      .limit(1)
    if (!resource || !operation) throw e.DATABASE_PROVISIONING_FAILED()
    return {
      database: safeDatabase(resource),
      operation: safeOperation(operation),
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
    return { database: safeDatabase(resource) }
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
    await db.insert(managedDatabaseAudit).values({
      id: randomUUID(),
      databaseId: input.databaseId,
      actorId: context.user.id,
      action: "connection.reveal",
    })
    return {
      variableName: "DATABASE_URL",
      uri: decryptDatabaseUri(credential.encryptedUri),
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
  get: getDatabase,
  revealConnection,
  listSchemas,
  listTables,
  selectRows,
}

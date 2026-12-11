import { CoreInternalError } from "../errors/index.js"
import { randomUUID } from "node:crypto"
import {
  createManagedDatabaseIntent,
  findManagedDatabaseResource,
  findManagedDatabaseProjectAccess,
  findManagedDatabaseCreateOperation,
  findLatestManagedDatabaseOperation,
  findManagedDatabaseCredential,
  latestManagedDatabaseOperationSummary,
  listManagedDatabaseResources,
  recordManagedDatabaseAudit,
  upsertManagedDatabaseCredential,
  type ManagedDatabaseCredential,
  type ManagedDatabaseOperation,
  type ManagedDatabaseResource,
  type ManagedDatabaseProjectAccess,
} from "./persistence.js"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import {
  grantMigrationPrivileges,
  listDatabaseSchemas,
  listDatabaseTables,
  retrieveDirectNeonUri,
  selectDatabaseRows,
} from "./neon.js"
import { decryptDatabaseUri, encryptDatabaseUri } from "./secrets.js"
import { provisionManagedDatabase } from "./provisioning.js"

type ExistingCreate = NonNullable<Awaited<ReturnType<typeof findManagedDatabaseCreateOperation>>>

export async function authorizeManagedDatabaseProject(input: {
  userId: string
  projectId: string
  requireManager?: boolean
}): Promise<
  | { kind: "missing" }
  | { kind: "forbidden" }
  | { kind: "authorized"; project: ManagedDatabaseProjectAccess }
> {
  const project = await findManagedDatabaseProjectAccess({ userId: input.userId, projectId: input.projectId })
  if (!project) return { kind: "missing" }
  if (input.requireManager && !hasManagingRole(project.role)) return { kind: "forbidden" }
  return { kind: "authorized", project }
}

export async function listManagedDatabasesForCaller(input: {
  userId: string
  projectId: string
}): Promise<
  | { kind: "missing" }
  | { kind: "forbidden" }
  | { kind: "listed"; resources: Awaited<ReturnType<typeof listManagedDatabaseResources>> }
> {
  const authorization = await authorizeManagedDatabaseProject(input)
  if (authorization.kind !== "authorized") return authorization
  const resources = await listManagedDatabaseResources(authorization.project.id)
  return { kind: "listed", resources }
}

export async function getManagedDatabaseForCaller(input: {
  userId: string
  projectId: string
  databaseId: string
  requireManager?: boolean
}): Promise<ManagedDatabaseResource | null> {
  const authorization = await authorizeManagedDatabaseProject(input)
  if (authorization.kind !== "authorized") return null
  return findManagedDatabaseResource({
    databaseId: input.databaseId,
    projectId: authorization.project.id,
  })
}

export async function getManagedDatabaseOverviewForCaller(input: {
  userId: string
  projectId: string
  databaseId: string
}): Promise<
  | null
  | {
      resource: ManagedDatabaseResource
      latestOperation: Awaited<ReturnType<typeof latestManagedDatabaseOperationSummary>>
    }
> {
  const resource = await getManagedDatabaseForCaller(input)
  if (!resource) return null
  const latestOperation = await latestManagedDatabaseOperationSummary(resource.id)
  return { resource, latestOperation }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505"
}

function belongsToCaller(existing: ExistingCreate, projectId: string, userId: string): boolean {
  return existing.operation.type === "create" &&
    existing.resource.projectId === projectId &&
    existing.operation.requestedBy === userId
}

async function beginManagedDatabaseIntent(input: {
  projectId: string
  environment: string
  name: string
  regionId: string
  userId: string
  idempotencyKey: string
}): Promise<
  | { kind: "created"; resourceId: string; operationId: string }
  | { kind: "existing"; existing: ExistingCreate }
  | { kind: "forbidden" }
  | { kind: "name-conflict" }
> {
  const existing = await findManagedDatabaseCreateOperation(input.idempotencyKey)
  if (existing) {
    return belongsToCaller(existing, input.projectId, input.userId)
      ? { kind: "existing", existing }
      : { kind: "forbidden" }
  }

  const resourceId = randomUUID()
  const operationId = randomUUID()
  const now = new Date()
  try {
    await createManagedDatabaseIntent({
      resource: {
        id: resourceId,
        projectId: input.projectId,
        environment: input.environment,
        name: input.name,
        regionId: input.regionId,
        status: "provisioning",
        createdBy: input.userId,
      },
      operation: {
        id: operationId,
        databaseId: resourceId,
        type: "create",
        status: "running",
        idempotencyKey: input.idempotencyKey,
        requestedBy: input.userId,
        createdAt: now,
        updatedAt: now,
      },
      audit: {
        id: randomUUID(),
        databaseId: resourceId,
        actorId: input.userId,
        action: "create",
      },
    })
    return { kind: "created", resourceId, operationId }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const repeated = await findManagedDatabaseCreateOperation(input.idempotencyKey)
    if (!repeated) return { kind: "name-conflict" }
    return belongsToCaller(repeated, input.projectId, input.userId)
      ? { kind: "existing", existing: repeated }
      : { kind: "forbidden" }
  }
}

export async function createManagedDatabase(input: {
  projectId: string
  environment: string
  name: string
  regionId: string
  userId: string
  idempotencyKey: string
}): Promise<
  | { kind: "forbidden" }
  | { kind: "name-conflict" }
  | { kind: "provisioning-failed" }
  | { kind: "created"; resource: ManagedDatabaseResource; operation: ManagedDatabaseOperation }
> {
  const intent = await beginManagedDatabaseIntent(input)
  if (intent.kind === "forbidden" || intent.kind === "name-conflict") return intent
  if (intent.kind === "existing") {
    const { resource, operation } = intent.existing
    if (operation.type !== "create" || resource.projectId !== input.projectId || operation.requestedBy !== input.userId) {
      return { kind: "forbidden" }
    }
    if (resource.status !== "provisioning" && resource.status !== "needs_reconciliation") {
      return { kind: "created", resource, operation }
    }
    const resumed = await provisionManagedDatabase({
      id: resource.id,
      operationId: operation.id,
      projectId: resource.projectId,
      name: resource.name,
      regionId: resource.regionId,
      providerProjectId: resource.providerProjectId,
      providerBranchId: resource.providerBranchId,
      providerDatabaseName: resource.providerDatabaseName,
      allowProviderCreate: false,
    })
    return resumed.kind === "ready"
      ? { kind: "created", resource: resumed.resource, operation: resumed.operation }
      : { kind: "provisioning-failed" }
  }
  const created = await provisionManagedDatabase({
    id: intent.resourceId,
    operationId: intent.operationId,
    projectId: input.projectId,
    name: input.name,
    regionId: input.regionId,
    providerProjectId: null,
    providerBranchId: null,
    providerDatabaseName: null,
    allowProviderCreate: true,
  })
  return created.kind === "ready"
    ? { kind: "created", resource: created.resource, operation: created.operation }
    : { kind: "provisioning-failed" }
}

export async function retryManagedDatabaseProvisioning(input: {
  resource: ManagedDatabaseResource
}): Promise<
  | { kind: "not-retryable" }
  | { kind: "missing-operation" }
  | { kind: "failed" }
  | { kind: "missing-resource" }
  | { kind: "ready"; resource: ManagedDatabaseResource; operation: ManagedDatabaseOperation }
> {
  const resource = input.resource
  if (resource.status !== "ready" && resource.status !== "needs_reconciliation" && resource.status !== "provisioning") {
    return { kind: "not-retryable" }
  }
  const operation = await findLatestManagedDatabaseOperation({ databaseId: resource.id, type: "create" })
  if (!operation) return { kind: "missing-operation" }
  if (resource.status === "ready") return { kind: "ready", resource, operation }
  const result = await provisionManagedDatabase({
    id: resource.id,
    operationId: operation.id,
    projectId: resource.projectId,
    name: resource.name,
    regionId: resource.regionId,
    providerProjectId: resource.providerProjectId,
    providerBranchId: resource.providerBranchId,
    providerDatabaseName: resource.providerDatabaseName,
    allowProviderCreate: false,
  })
  if (result.kind === "failed") return { kind: "failed" }
  if (result.kind === "missing") return { kind: "missing-resource" }
  return { kind: "ready", resource: result.resource, operation: result.operation }
}

export async function revealManagedDatabaseConnection(input: {
  resource: ManagedDatabaseResource
  userId: string
}): Promise<
  | { kind: "not-ready" }
  | { kind: "missing-credential" }
  | { kind: "revealed"; runtimeUri: string; migrationUri: string | null }
> {
  const { resource, userId } = input
  if (resource.status !== "ready") return { kind: "not-ready" }
  const credential = await findManagedDatabaseCredential({ databaseId: resource.id, purpose: "application" })
  if (!credential) return { kind: "missing-credential" }
  const ownerCredential = await findManagedDatabaseCredential({ databaseId: resource.id, purpose: "owner" })
  if (!ownerCredential) return { kind: "missing-credential" }
  await grantMigrationPrivileges(
    decryptDatabaseUri(ownerCredential.encryptedUri),
    resource.providerDatabaseName ?? "neondb",
    credential.roleName
  )
  let directCredential: ManagedDatabaseCredential | undefined = await findManagedDatabaseCredential({ databaseId: resource.id, purpose: "application_unpooled" })
  if (!directCredential && resource.providerProjectId && resource.providerBranchId && resource.providerDatabaseName) {
    const uri = await retrieveDirectNeonUri({
      projectId: resource.providerProjectId,
      branchId: resource.providerBranchId,
      databaseName: resource.providerDatabaseName,
      roleName: credential.roleName,
      pooledUri: decryptDatabaseUri(credential.encryptedUri),
    })
    directCredential = await upsertManagedDatabaseCredential({
      id: randomUUID(),
      databaseId: resource.id,
      purpose: "application_unpooled",
      roleName: credential.roleName,
      encryptedUri: encryptDatabaseUri(uri),
    })
  }
  await recordManagedDatabaseAudit({
    id: randomUUID(),
    databaseId: resource.id,
    actorId: userId,
    action: "connection.reveal",
  })
  return {
    kind: "revealed",
    runtimeUri: decryptDatabaseUri(credential.encryptedUri),
    migrationUri: directCredential ? decryptDatabaseUri(directCredential.encryptedUri) : null,
  }
}

export async function getManagedDatabaseViewerUri(databaseId: string): Promise<string | null> {
  const credential = await findManagedDatabaseCredential({ databaseId, purpose: "viewer" })
  return credential ? decryptDatabaseUri(credential.encryptedUri) : null
}

export async function inspectManagedDatabaseSchemas(input: {
  resource: ManagedDatabaseResource
}): Promise<{ kind: "not-ready" } | { kind: "ready"; schemas: Awaited<ReturnType<typeof listDatabaseSchemas>> }> {
  if (input.resource.status !== "ready") return { kind: "not-ready" }
  const uri = await getManagedDatabaseViewerUri(input.resource.id)
  if (!uri) throw new CoreInternalError("Viewer connection unavailable")
  return { kind: "ready", schemas: await listDatabaseSchemas(uri) }
}

export async function inspectManagedDatabaseTables(input: {
  resource: ManagedDatabaseResource
  schema: string
}): Promise<{ kind: "not-ready" } | { kind: "ready"; tables: Awaited<ReturnType<typeof listDatabaseTables>> }> {
  if (input.resource.status !== "ready") return { kind: "not-ready" }
  const uri = await getManagedDatabaseViewerUri(input.resource.id)
  if (!uri) throw new CoreInternalError("Viewer connection unavailable")
  return { kind: "ready", tables: await listDatabaseTables(uri, input.schema) }
}

export async function inspectManagedDatabaseRows(input: {
  resource: ManagedDatabaseResource
  schema: string
  table: string
  page: number
  pageSize: number
}): Promise<{ kind: "not-ready" } | { kind: "ready"; result: Awaited<ReturnType<typeof selectDatabaseRows>> }> {
  if (input.resource.status !== "ready") return { kind: "not-ready" }
  const uri = await getManagedDatabaseViewerUri(input.resource.id)
  if (!uri) throw new CoreInternalError("Viewer connection unavailable")
  return {
    kind: "ready",
    result: await selectDatabaseRows(uri, input.schema, input.table, input.page, input.pageSize),
  }
}

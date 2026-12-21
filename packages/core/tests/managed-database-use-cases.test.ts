import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  createIntent: vi.fn(),
  findProjectAccess: vi.fn(),
  findResource: vi.fn(),
  listResources: vi.fn(),
  latestSummary: vi.fn(),
  findCreate: vi.fn(),
  findLatest: vi.fn(),
  findCredential: vi.fn(),
  recordAudit: vi.fn(),
  upsertCredential: vi.fn(),
  grantPrivileges: vi.fn(),
  listSchemas: vi.fn(),
  listTables: vi.fn(),
  selectRows: vi.fn(),
  retrieveDirectUri: vi.fn(),
  decryptUri: vi.fn(),
  encryptUri: vi.fn(),
  provision: vi.fn(),
}))

vi.mock("../src/managed-databases/persistence.js", () => ({
  createManagedDatabaseIntent: mocks.createIntent,
  findManagedDatabaseResource: mocks.findResource,
  findManagedDatabaseProjectAccess: mocks.findProjectAccess,
  findManagedDatabaseCreateOperation: mocks.findCreate,
  findLatestManagedDatabaseOperation: mocks.findLatest,
  findManagedDatabaseCredential: mocks.findCredential,
  latestManagedDatabaseOperationSummary: mocks.latestSummary,
  listManagedDatabaseResources: mocks.listResources,
  recordManagedDatabaseAudit: mocks.recordAudit,
  upsertManagedDatabaseCredential: mocks.upsertCredential,
}))
vi.mock("../src/managed-databases/neon.js", () => ({
  grantMigrationPrivileges: mocks.grantPrivileges,
  listDatabaseSchemas: mocks.listSchemas,
  listDatabaseTables: mocks.listTables,
  retrieveDirectNeonUri: mocks.retrieveDirectUri,
  selectDatabaseRows: mocks.selectRows,
}))
vi.mock("../src/managed-databases/secrets.js", () => ({
  decryptDatabaseUri: mocks.decryptUri,
  encryptDatabaseUri: mocks.encryptUri,
}))
vi.mock("../src/managed-databases/provisioning.js", () => ({
  provisionManagedDatabase: mocks.provision,
}))

import {
  authorizeManagedDatabaseProject,
  createManagedDatabase,
  getManagedDatabaseForCaller,
  getManagedDatabaseOverviewForCaller,
  listManagedDatabasesForCaller,
  retryManagedDatabaseProvisioning,
  revealManagedDatabaseConnection,
  inspectManagedDatabaseSchemas,
} from "../src/managed-databases/use-cases.js"
import type {
  ManagedDatabaseOperation,
  ManagedDatabaseResource,
} from "../src/managed-databases/persistence.js"

const resource = (status: string): ManagedDatabaseResource => ({
  id: "database-1", projectId: "project-1", environment: "development", name: "app",
  regionId: "region-1", status, providerProjectId: "ep-1", providerBranchId: "br-1",
  providerDatabaseName: "db-1", providerDeletedAt: null, recoveryExpiresAt: null,
  createdBy: "user-1", createdAt: new Date(0), updatedAt: new Date(0),
})

const operation = (status = "running"): ManagedDatabaseOperation => ({
  id: "operation-1", databaseId: "database-1", type: "create", status,
  idempotencyKey: "key-1", providerOperationId: null, requestedBy: "user-1",
  errorCode: null, safeErrorSummary: null, createdAt: new Date(0), updatedAt: new Date(0),
})

describe("managed database Core use cases", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.decryptUri.mockImplementation((value: string) => `plain:${value}`)
    mocks.encryptUri.mockImplementation((value: string) => `encrypted:${value}`)
  })

  it("resumes only a create operation owned by the same caller and project", async () => {
    const existing = { resource: resource("provisioning"), operation: operation() }
    mocks.findCreate.mockResolvedValue(existing)
    mocks.provision.mockResolvedValue({ kind: "ready", resource: existing.resource, operation: existing.operation })

    await expect(createManagedDatabase({
      projectId: "project-1", environment: "development", name: "app", regionId: "region-1",
      userId: "user-1", idempotencyKey: "key-1",
    })).resolves.toEqual({ kind: "created", resource: existing.resource, operation: existing.operation })
    await expect(createManagedDatabase({
      projectId: "project-1", environment: "development", name: "app", regionId: "region-1",
      userId: "other-user", idempotencyKey: "key-1",
    })).resolves.toEqual({ kind: "forbidden" })
    expect(mocks.provision).toHaveBeenCalledOnce()
  })

  it("keeps project manager policy in Core", async () => {
    mocks.findProjectAccess.mockResolvedValue({ id: "project-1", role: "member" })
    await expect(authorizeManagedDatabaseProject({
      userId: "user-1", projectId: "project-1", requireManager: true,
    })).resolves.toEqual({ kind: "forbidden" })
    await expect(authorizeManagedDatabaseProject({
      userId: "user-1", projectId: "project-1",
    })).resolves.toEqual({ kind: "authorized", project: { id: "project-1", role: "member" } })
  })

  it("authorizes managed database reads before fetching project data", async () => {
    mocks.findProjectAccess.mockResolvedValue(null)
    await expect(listManagedDatabasesForCaller({
      userId: "user-1", projectId: "project-1",
    })).resolves.toEqual({ kind: "missing" })
    expect(mocks.listResources).not.toHaveBeenCalled()

    mocks.findProjectAccess.mockResolvedValue({
      id: "project-1", organizationId: "organization-1", role: "member", name: "Project",
    })
    const listed = [{ id: "database-1", name: "app", createdAt: new Date(0) }]
    mocks.listResources.mockResolvedValue(listed)
    await expect(listManagedDatabasesForCaller({
      userId: "user-1", projectId: "project-1",
    })).resolves.toEqual({ kind: "listed", resources: listed })
    expect(mocks.listResources).toHaveBeenCalledExactlyOnceWith("project-1")
  })

  it("keeps project and manager authorization with database resource reads", async () => {
    mocks.findProjectAccess.mockResolvedValue({
      id: "project-1", organizationId: "organization-1", role: "member", name: "Project",
    })
    await expect(getManagedDatabaseForCaller({
      userId: "user-1", projectId: "project-1", databaseId: "database-1", requireManager: true,
    })).resolves.toBeNull()
    expect(mocks.findResource).not.toHaveBeenCalled()

    mocks.findResource.mockResolvedValue(resource("ready"))
    mocks.latestSummary.mockResolvedValue({ type: "create", errorCode: null })
    await expect(getManagedDatabaseOverviewForCaller({
      userId: "user-1", projectId: "project-1", databaseId: "database-1",
    })).resolves.toEqual({
      resource: resource("ready"),
      latestOperation: { type: "create", errorCode: null },
    })
    expect(mocks.findResource).toHaveBeenCalledExactlyOnceWith({
      databaseId: "database-1", projectId: "project-1",
    })
    expect(mocks.latestSummary).toHaveBeenCalledExactlyOnceWith("database-1")
  })

  it("turns a unique-name race without an idempotency replay into a conflict", async () => {
    mocks.findCreate.mockResolvedValue(undefined)
    mocks.createIntent.mockRejectedValue({ code: "23505" })

    await expect(createManagedDatabase({
      projectId: "project-1", environment: "development", name: "taken", regionId: "region-1",
      userId: "user-1", idempotencyKey: "key-1",
    })).resolves.toEqual({ kind: "name-conflict" })
    expect(mocks.findCreate).toHaveBeenCalledTimes(2)
  })

  it("returns the existing operation for ready retry and does not query for non-retryable states", async () => {
    mocks.findLatest.mockResolvedValue(operation("succeeded"))
    await expect(retryManagedDatabaseProvisioning({ resource: resource("ready") })).resolves.toEqual({
      kind: "ready", resource: resource("ready"), operation: operation("succeeded"),
    })
    await expect(retryManagedDatabaseProvisioning({ resource: resource("deleted") })).resolves.toEqual({
      kind: "not-retryable",
    })
    expect(mocks.findLatest).toHaveBeenCalledOnce()
  })

  it("stops before owner or provider reads when the application credential is missing", async () => {
    mocks.findCredential.mockResolvedValue(undefined)
    await expect(revealManagedDatabaseConnection({ resource: resource("ready"), userId: "user-1" })).resolves.toEqual({
      kind: "missing-credential",
    })
    expect(mocks.findCredential).toHaveBeenCalledExactlyOnceWith({ databaseId: "database-1", purpose: "application" })
    expect(mocks.grantPrivileges).not.toHaveBeenCalled()
    expect(mocks.retrieveDirectUri).not.toHaveBeenCalled()
    expect(mocks.recordAudit).not.toHaveBeenCalled()
  })

  it("preserves reveal credential, provider, upsert, and audit ordering", async () => {
    const events: string[] = []
    mocks.findCredential.mockImplementation(async ({ purpose }: { purpose: string }) => {
      events.push(`read:${purpose}`)
      if (purpose === "application") return { roleName: "app", encryptedUri: "pooled" }
      if (purpose === "owner") return { encryptedUri: "owner" }
      return undefined
    })
    mocks.grantPrivileges.mockImplementation(async () => { events.push("grant") })
    mocks.retrieveDirectUri.mockImplementation(async () => { events.push("direct-uri"); return "direct" })
    mocks.upsertCredential.mockImplementation(async () => { events.push("upsert"); return { encryptedUri: "direct-encrypted" } })
    mocks.recordAudit.mockImplementation(async () => { events.push("audit") })

    await expect(revealManagedDatabaseConnection({ resource: resource("ready"), userId: "user-1" })).resolves.toEqual({
      kind: "revealed", runtimeUri: "plain:pooled", migrationUri: "plain:direct-encrypted",
    })
    expect(events).toEqual([
      "read:application", "read:owner", "grant", "read:application_unpooled", "direct-uri", "upsert", "audit",
    ])
  })

  it("keeps database inspection behind ready state and uses the viewer connection", async () => {
    await expect(inspectManagedDatabaseSchemas({ resource: resource("provisioning") })).resolves.toEqual({
      kind: "not-ready",
    })
    expect(mocks.findCredential).not.toHaveBeenCalled()
    expect(mocks.listSchemas).not.toHaveBeenCalled()

    mocks.findCredential.mockResolvedValue({ encryptedUri: "viewer" })
    mocks.listSchemas.mockResolvedValue(["public"])
    await expect(inspectManagedDatabaseSchemas({ resource: resource("ready") })).resolves.toEqual({
      kind: "ready", schemas: ["public"],
    })
    expect(mocks.findCredential).toHaveBeenCalledExactlyOnceWith({ databaseId: "database-1", purpose: "viewer" })
    expect(mocks.listSchemas).toHaveBeenCalledExactlyOnceWith("plain:viewer")
  })
})

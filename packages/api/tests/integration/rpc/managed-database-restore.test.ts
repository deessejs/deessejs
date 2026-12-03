/**
 * @testClass integration
 * @database postgres
 */
import { randomUUID } from "node:crypto"
import { and, eq } from "drizzle-orm"
import { afterEach, describe, expect, inject, it, vi } from "vitest"
import { call } from "@orpc/server"
import { db, managedDatabaseAudit, managedDatabaseCredential, managedDatabaseOperation, managedDatabaseResource } from "@workspace/database"
import { githubProject, member, organization, user } from "@workspace/database/schema"
import { appRouter } from "../../../src/orpc/index.js"
import { encryptDatabaseUri } from "../../../src/core/managed-databases/secrets.js"
import { NeonApiError } from "../../../src/core/managed-databases/neon.js"

const provider = vi.hoisted(() => ({
  exists: vi.fn<() => Promise<boolean>>(),
  recover: vi.fn<(projectId: string) => Promise<string[]>>(),
  listBranches: vi.fn<(projectId: string, branchId: string) => Promise<string[]>>(),
  listRecoverable: vi.fn<(projectId: string) => Promise<{ recoverable: boolean; unavailable: boolean }>>(),
  delete: vi.fn<(projectId: string) => Promise<void>>(),
  verify: vi.fn<(uri: string) => Promise<unknown>>(),
}))

vi.mock("@workspace/env/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("@workspace/env/server")>()
  return {
    ...original,
    serverEnv: new Proxy(original.serverEnv, {
      get(target, property, receiver) {
        if (property === "NEON_API_KEY") return "synthetic-test-key"
        if (property === "NEON_DATABASE_ENCRYPTION_KEY") return "a".repeat(64)
        return Reflect.get(target, property, receiver)
      },
    }),
  }
})

vi.mock("../../../src/core/managed-databases/neon.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../src/core/managed-databases/neon.js")>()
  return {
    ...original,
    neonProjectExists: (...args: Parameters<typeof original.neonProjectExists>) => provider.exists(...args),
    recoverNeonProject: (...args: Parameters<typeof original.recoverNeonProject>) => provider.recover(...args),
    listNeonBranchIds: (...args: Parameters<typeof original.listNeonBranchIds>) => provider.listBranches(...args),
    listRecoverableNeonProjectIds: (...args: Parameters<typeof original.listRecoverableNeonProjectIds>) => provider.listRecoverable(...args),
    deleteNeonProject: (...args: Parameters<typeof original.deleteNeonProject>) => provider.delete(...args),
    listDatabaseSchemas: (...args: Parameters<typeof original.listDatabaseSchemas>) => provider.verify(...args),
  }
})

const POSTGRES_READY = inject("postgres:ready") === true

describe("managed database restore", () => {
  if (!POSTGRES_READY) {
    it.skip("requires the disposable PostgreSQL test database", () => {})
  } else {
    afterEach(async () => {
      vi.clearAllMocks()
    })

    it("restores the mapped Neon project and enables the existing DS resource after checking both connections", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      try {
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.id).toBe(fixture.databaseId)
        expect(result.database.status).toBe("ready")
        expect(provider.recover).toHaveBeenCalledExactlyOnceWith("ep-mapped-project")
        expect(provider.verify).toHaveBeenCalledTimes(2)
        const [resource] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, fixture.databaseId))
        expect(resource?.providerProjectId).toBe("ep-mapped-project")
        expect(resource?.providerBranchId).toBe("br-mapped-branch")
        const [operation] = await db.select().from(managedDatabaseOperation).where(and(
          eq(managedDatabaseOperation.databaseId, fixture.databaseId),
          eq(managedDatabaseOperation.type, "restore")
        ))
        expect(operation?.status).toBe("succeeded")
        const [audit] = await db.select().from(managedDatabaseAudit).where(eq(managedDatabaseAudit.databaseId, fixture.databaseId))
        expect(audit?.action).toBe("restore")
      } finally {
        await fixture.cleanup()
      }
    })

    it("reconciles a POST that did not reach Neon before retrying", async () => {
      provider.exists.mockResolvedValue(false)
      let restoreReachedNeon = false
      provider.recover.mockImplementation(async () => {
        if (!restoreReachedNeon) throw new Error("request timed out before reaching Neon")
        return ["br-mapped-branch"]
      })
      provider.listRecoverable.mockResolvedValue({ recoverable: true, unavailable: false })
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      const idempotencyKey = randomUUID()
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey,
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.recover).toHaveBeenCalledTimes(1)
        restoreReachedNeon = true
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.status).toBe("ready")
        expect(provider.listRecoverable).toHaveBeenCalledExactlyOnceWith("ep-mapped-project")
        expect(provider.recover).toHaveBeenCalledTimes(2)
        expect(provider.recover).toHaveBeenLastCalledWith("ep-mapped-project")
      } finally {
        await fixture.cleanup()
      }
    })

    it("reconciles a completed POST with a lost response by finding the active mapped project", async () => {
      let projectIsActive = false
      provider.exists.mockImplementation(async () => projectIsActive)
      provider.recover.mockImplementation(async () => {
        projectIsActive = true
        throw new Error("response lost after Neon completed recovery")
      })
      provider.listBranches.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.status).toBe("ready")
        expect(provider.recover).toHaveBeenCalledTimes(1)
        expect(provider.listBranches).toHaveBeenCalledExactlyOnceWith("ep-mapped-project", "br-mapped-branch")
      } finally {
        await fixture.cleanup()
      }
    })

    it("requires manual reconciliation when the exact project is not confirmed recoverable", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockRejectedValue(new Error("request timed out"))
      provider.listRecoverable.mockResolvedValue({ recoverable: false, unavailable: false })
      const fixture = await createFixture()
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.listRecoverable).toHaveBeenCalledExactlyOnceWith("ep-mapped-project")
        expect(provider.recover).toHaveBeenCalledTimes(1)
        const [resource] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, fixture.databaseId))
        expect(resource?.status).toBe("needs_reconciliation")
        await expect(call(appRouter.managedDatabases.revealConnection, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
        }, { context: fixture.context })).rejects.toBeDefined()
        await expect(call(appRouter.managedDatabases.delete, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.delete).not.toHaveBeenCalled()
      } finally {
        await fixture.cleanup()
      }
    })

    it("allows retry after Neon reports the recovery request is locked", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockRejectedValueOnce(new NeonApiError(423))
      provider.recover.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.status).toBe("ready")
        expect(provider.recover).toHaveBeenCalledTimes(2)
        expect(provider.listRecoverable).not.toHaveBeenCalled()
      } finally {
        await fixture.cleanup()
      }
    })

    it("reconciles an already-restored project by its exact stored branch", async () => {
      provider.exists.mockResolvedValue(true)
      provider.listBranches.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      try {
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.status).toBe("ready")
        expect(provider.recover).not.toHaveBeenCalled()
        expect(provider.listBranches).toHaveBeenCalledExactlyOnceWith("ep-mapped-project", "br-mapped-branch")
        expect(provider.verify).toHaveBeenCalledTimes(2)
      } finally {
        await fixture.cleanup()
      }
    })

    it("expires the existing mapping without calling Neon or creating a replacement", async () => {
      const fixture = await createFixture({ recoveryExpiresAt: new Date(Date.now() - 1) })
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.exists).not.toHaveBeenCalled()
        expect(provider.recover).not.toHaveBeenCalled()
        const [resource] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, fixture.databaseId))
        expect(resource?.status).toBe("deleted")
        expect(resource?.providerProjectId).toBe("ep-mapped-project")
      } finally {
        await fixture.cleanup()
      }
    })

    it("claims the resource before recovery so concurrent requests cannot issue duplicate POSTs", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      try {
        const results = await Promise.allSettled([
          call(appRouter.managedDatabases.restore, {
            projectId: fixture.projectId,
            databaseId: fixture.databaseId,
            idempotencyKey: randomUUID(),
          }, { context: fixture.context }),
          call(appRouter.managedDatabases.restore, {
            projectId: fixture.projectId,
            databaseId: fixture.databaseId,
            idempotencyKey: randomUUID(),
          }, { context: fixture.context }),
        ])
        expect(results.some((result) => result.status === "fulfilled")).toBe(true)
        expect(provider.recover).toHaveBeenCalledTimes(1)
      } finally {
        await fixture.cleanup()
      }
    })
  }
})

async function createFixture(input: { recoveryExpiresAt?: Date } = {}) {
  const userId = `restore-${randomUUID()}`
  const organizationId = randomUUID()
  const projectId = randomUUID()
  const databaseId = randomUUID()
  const createdAt = new Date()
  const uri = "postgresql://test:test@127.0.0.1:5432/test"
  await db.insert(user).values({ id: userId, name: userId, email: `${userId}@example.test`, emailVerified: true })
  await db.insert(organization).values({ id: organizationId, name: userId, slug: `restore-${randomUUID().slice(0, 8)}`, createdAt })
  await db.insert(member).values({ id: randomUUID(), organizationId, userId, role: "owner", createdAt })
  await db.insert(githubProject).values({
    id: projectId, organizationId, repositoryId: randomUUID(), repositoryFullName: "fixture/restore",
    repositoryUrl: "https://github.com/fixture/restore", defaultBranch: "main", importedAt: createdAt,
  })
  await db.insert(managedDatabaseResource).values({
    id: databaseId, projectId, environment: "development", name: "Fixture DB", regionId: "aws-us-east-1",
    status: "deleted_recoverable", providerProjectId: "ep-mapped-project", providerBranchId: "br-mapped-branch",
    providerDatabaseName: "neondb", providerDeletedAt: createdAt,
    recoveryExpiresAt: input.recoveryExpiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000), createdBy: userId, createdAt, updatedAt: createdAt,
  })
  await db.insert(managedDatabaseCredential).values([
    { id: randomUUID(), databaseId, purpose: "application", roleName: "app", encryptedUri: encryptDatabaseUri(uri) },
    { id: randomUUID(), databaseId, purpose: "application_unpooled", roleName: "app", encryptedUri: encryptDatabaseUri(uri) },
  ])
  return {
    projectId,
    databaseId,
    context: {
      headers: new Headers(),
      user: { id: userId },
      session: { activeOrganizationId: organizationId },
      requestId: "managed-database-restore-test",
    } as never,
    async cleanup() {
      await db.delete(managedDatabaseResource).where(eq(managedDatabaseResource.id, databaseId))
      await db.delete(githubProject).where(eq(githubProject.id, projectId))
      await db.delete(organization).where(eq(organization.id, organizationId))
      await db.delete(user).where(eq(user.id, userId))
    },
  }
}

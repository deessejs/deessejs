/**
 * @testClass integration
 * @database postgres
 */
import { randomUUID } from "node:crypto"
import { and, eq } from "drizzle-orm"
import postgres from "postgres"
import { afterEach, describe, expect, inject, it, vi } from "vitest"
import { call } from "@orpc/server"
import { db, managedDatabaseAudit, managedDatabaseCredential, managedDatabaseOperation, managedDatabaseResource } from "@workspace/database"
import { githubProject, member, organization, user } from "@workspace/database/schema"
import { appRouter } from "../../../src/orpc/index.js"
import { createCoreClient } from "@workspace/core/client"
import { encryptDatabaseUri } from "@workspace/core/managed-databases"
import { createNeonProviderRequestFailedError } from "@workspace/core/errors"
import { serverEnv } from "@workspace/env/server"

const provider = vi.hoisted(() => ({
  exists: vi.fn<() => Promise<boolean>>(),
  recover: vi.fn<(projectId: string) => Promise<string[]>>(),
  listBranches: vi.fn<(projectId: string, branchId: string) => Promise<string[]>>(),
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

vi.mock("@workspace/core/managed-databases", async (importOriginal) => {
  const original = await importOriginal<typeof import("@workspace/core/managed-databases")>()
  return {
    ...original,
    neonProjectExists: (...args: Parameters<typeof original.neonProjectExists>) => provider.exists(...args),
    recoverNeonProject: (...args: Parameters<typeof original.recoverNeonProject>) => provider.recover(...args),
    listNeonBranchIds: (...args: Parameters<typeof original.listNeonBranchIds>) => provider.listBranches(...args),
    deleteNeonProject: (...args: Parameters<typeof original.deleteNeonProject>) => provider.delete(...args),
    listDatabaseSchemas: (...args: Parameters<typeof original.listDatabaseSchemas>) => provider.verify(...args),
  }
})

vi.mock("../../../../core/dist/managed-databases/neon.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../../core/dist/managed-databases/neon.js")>()
  return {
    ...original,
    neonProjectExists: (...args: Parameters<typeof original.neonProjectExists>) => provider.exists(...args),
    recoverNeonProject: (...args: Parameters<typeof original.recoverNeonProject>) => provider.recover(...args),
    listNeonBranchIds: (...args: Parameters<typeof original.listNeonBranchIds>) => provider.listBranches(...args),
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

    it("does not repeat a POST that may not have reached Neon", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockRejectedValue(new Error("request timed out before reaching Neon"))
      const fixture = await createFixture()
      const idempotencyKey = randomUUID()
      try {
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey,
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.recover).toHaveBeenCalledTimes(1)
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.recover).toHaveBeenCalledTimes(1)
        const [resource] = await db.select().from(managedDatabaseResource).where(eq(managedDatabaseResource.id, fixture.databaseId))
        expect(resource?.status).toBe("needs_reconciliation")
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

    it("reconciles a lost successful POST after the recovery deadline before expiring the mapping", async () => {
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
        await db.update(managedDatabaseResource)
          .set({ recoveryExpiresAt: new Date(Date.now() - 1) })
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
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

    it("does not repeat recovery when the active-project GET is stale after a completed POST", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockRejectedValueOnce(new Error("response lost after Neon completed recovery"))
      const staleRecoverableListing = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ projects: [{ id: "ep-mapped-project" }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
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
        expect(provider.recover).toHaveBeenCalledTimes(1)
        expect(provider.listBranches).not.toHaveBeenCalled()
        expect(staleRecoverableListing).not.toHaveBeenCalled()
      } finally {
        staleRecoverableListing.mockRestore()
        await fixture.cleanup()
      }
    })

    it("recovers an abandoned pre-submission claim after its lease expires", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockResolvedValue(["br-mapped-branch"])
      provider.verify.mockResolvedValue([])
      const fixture = await createFixture()
      const operationId = randomUUID()
      const oldUpdatedAt = new Date(Date.now() - 10 * 60 * 1000)
      try {
        await db.update(managedDatabaseResource).set({ status: "provisioning", updatedAt: oldUpdatedAt })
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
        await db.insert(managedDatabaseOperation).values({
          id: operationId,
          databaseId: fixture.databaseId,
          type: "restore",
          status: "running",
          errorCode: "restore_claimed",
          idempotencyKey: randomUUID(),
          requestedBy: fixture.userId,
          createdAt: oldUpdatedAt,
          updatedAt: oldUpdatedAt,
        })
        const result = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(result.database.status).toBe("ready")
        expect(provider.recover).toHaveBeenCalledTimes(1)
        const [operation] = await db.select().from(managedDatabaseOperation).where(eq(managedDatabaseOperation.id, operationId))
        expect(operation?.status).toBe("succeeded")
        expect(operation?.requestedBy).toBe(fixture.userId)
      } finally {
        await fixture.cleanup()
      }
    })

    it("does not let a stale request overwrite a newer successful lease", async () => {
      provider.exists.mockResolvedValue(true)
      provider.listBranches.mockResolvedValue(["br-mapped-branch"])
      let releaseStaleVerification: ((error: Error) => void) | undefined
      let staleVerificationStarted: (() => void) | undefined
      const staleVerification = new Promise<unknown>((_, reject) => {
        releaseStaleVerification = reject
      })
      const staleStarted = new Promise<void>((resolve) => {
        staleVerificationStarted = resolve
      })
      let verificationCalls = 0
      provider.verify.mockImplementation(() => {
        verificationCalls += 1
        if (verificationCalls <= 2) {
          if (verificationCalls === 2) staleVerificationStarted?.()
          return staleVerification
        }
        return Promise.resolve([])
      })
      const fixture = await createFixture()
      const originalClaim = call(appRouter.managedDatabases.restore, {
        projectId: fixture.projectId,
        databaseId: fixture.databaseId,
        idempotencyKey: randomUUID(),
      }, { context: fixture.context })
      try {
        await staleStarted
        const staleAt = new Date(Date.now() - 10 * 60 * 1000)
        await db.update(managedDatabaseOperation)
          .set({ updatedAt: staleAt })
          .where(and(
            eq(managedDatabaseOperation.databaseId, fixture.databaseId),
            eq(managedDatabaseOperation.type, "restore")
          ))
        await db.update(managedDatabaseResource)
          .set({ updatedAt: staleAt })
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
        const newerResult = await call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })
        expect(newerResult.database.status).toBe("ready")
        releaseStaleVerification?.(new Error("stale verification failed"))
        await expect(originalClaim).rejects.toBeDefined()
        const [resource] = await db.select().from(managedDatabaseResource)
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
        const [operation] = await db.select().from(managedDatabaseOperation)
          .where(and(
            eq(managedDatabaseOperation.databaseId, fixture.databaseId),
            eq(managedDatabaseOperation.type, "restore")
          ))
        expect(resource?.status).toBe("ready")
        expect(operation?.status).toBe("succeeded")
        expect(provider.recover).not.toHaveBeenCalled()
      } finally {
        releaseStaleVerification?.(new Error("test cleanup"))
        await fixture.cleanup()
      }
    })

    it("keeps an abandoned post-submission claim uncertain if the project is not active", async () => {
      provider.exists.mockResolvedValue(false)
      provider.recover.mockRejectedValue(new Error("should not submit again"))
      const fixture = await createFixture()
      const oldUpdatedAt = new Date(Date.now() - 10 * 60 * 1000)
      try {
        await db.update(managedDatabaseResource).set({ status: "provisioning", updatedAt: oldUpdatedAt })
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
        await db.insert(managedDatabaseOperation).values({
          id: randomUUID(),
          databaseId: fixture.databaseId,
          type: "restore",
          status: "running",
          errorCode: "restore_post_started",
          idempotencyKey: randomUUID(),
          requestedBy: fixture.userId,
          createdAt: oldUpdatedAt,
          updatedAt: oldUpdatedAt,
        })
        await expect(call(appRouter.managedDatabases.restore, {
          projectId: fixture.projectId,
          databaseId: fixture.databaseId,
          idempotencyKey: randomUUID(),
        }, { context: fixture.context })).rejects.toBeDefined()
        expect(provider.recover).not.toHaveBeenCalled()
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
      provider.recover.mockRejectedValueOnce(createNeonProviderRequestFailedError(423))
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

    it("does not expire a mapping after a concurrent restore claim wins", async () => {
      const fixture = await createFixture({ recoveryExpiresAt: new Date(Date.now() - 1) })
      const pool = postgres(serverEnv.DATABASE_URL, { prepare: false, max: 3 })
      const idempotencyKey = randomUUID()
      let expiryRequest: Promise<{ ok: boolean; error?: unknown }> | undefined
      try {
        await pool.begin(async (tx) => {
          await tx`SELECT id FROM managed_database_resource WHERE id = ${fixture.databaseId} FOR UPDATE`
          expiryRequest = call(appRouter.managedDatabases.restore, {
            projectId: fixture.projectId,
            databaseId: fixture.databaseId,
            idempotencyKey,
          }, { context: fixture.context }).then(
            () => ({ ok: true }),
            (error: unknown) => ({ ok: false, error })
          )
          await waitForBlockedRestoreExpiry(pool)

          const claimedAt = new Date()
          await tx`UPDATE managed_database_resource SET status = 'provisioning', updated_at = ${claimedAt} WHERE id = ${fixture.databaseId}`
          await tx`INSERT INTO managed_database_operation (id, database_id, type, status, idempotency_key, requested_by, error_code, created_at, updated_at) VALUES (${randomUUID()}, ${fixture.databaseId}, 'restore', 'running', ${randomUUID()}, ${fixture.userId}, 'restore_claimed', ${claimedAt}, ${claimedAt})`
        })

        const result = await expiryRequest
        expect(result?.ok).toBe(false)
        const [resource] = await db.select().from(managedDatabaseResource)
          .where(eq(managedDatabaseResource.id, fixture.databaseId))
        const [operation] = await db.select().from(managedDatabaseOperation)
          .where(eq(managedDatabaseOperation.databaseId, fixture.databaseId))
        expect(resource?.status).toBe("provisioning")
        expect(operation?.status).toBe("running")
        expect(operation?.errorCode).toBe("restore_claimed")
        expect(provider.exists).not.toHaveBeenCalled()
        expect(provider.recover).not.toHaveBeenCalled()
      } finally {
        await pool.end()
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
    userId,
    context: {
      headers: new Headers(),
      user: { id: userId },
      session: { activeOrganizationId: organizationId },
      requestId: "managed-database-restore-test",
      core: createCoreClient(),
    } as never,
    async cleanup() {
      await db.delete(managedDatabaseResource).where(eq(managedDatabaseResource.id, databaseId))
      await db.delete(githubProject).where(eq(githubProject.id, projectId))
      await db.delete(organization).where(eq(organization.id, organizationId))
      await db.delete(user).where(eq(user.id, userId))
    },
  }
}

async function waitForBlockedRestoreExpiry(pool: ReturnType<typeof postgres>) {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    const rows = await pool`
      SELECT count(*)::int AS waiting
      FROM pg_stat_activity
      WHERE wait_event_type = 'Lock'
        AND query ILIKE '%update "managed_database_resource"%'
    `
    if ((rows[0]?.waiting ?? 0) > 0) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error("The restore expiry did not wait for the resource lock.")
}

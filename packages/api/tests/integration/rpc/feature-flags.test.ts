import { createHmac, randomUUID } from "node:crypto"
import { and, eq, inArray } from "drizzle-orm"
import { call } from "@orpc/server"
import { afterEach, describe, expect, it, inject } from "vitest"
import { getDeesse } from "@workspace/deesse"
import { createCoreClient } from "@workspace/core/client"
import { db } from "@workspace/database"
import {
  featureFlagState,
  githubProject,
  member,
  organization,
  session,
  user,
} from "@workspace/database/schema"
import { apiHost as api } from "../../../src/host.js"
import { appRouter } from "../../../src/orpc/index.js"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"
const prefix = `feature-flag-${randomUUID()}`
const createdUsers: string[] = []
const createdOrganizations: string[] = []
const createdProjects: string[] = []

afterEach(async () => {
  const projectIds = createdProjects.splice(0)
  const userIds = createdUsers.splice(0)
  const organizationIds = createdOrganizations.splice(0)
  if (projectIds.length > 0) {
    await db.delete(githubProject).where(inArray(githubProject.id, projectIds))
  }
  await db
    .delete(featureFlagState)
    .where(
      and(
        eq(featureFlagState.environment, "test"),
        eq(featureFlagState.key, "managed-databases")
      )
    )
  if (userIds.length > 0) {
    await db.delete(user).where(inArray(user.id, userIds))
  }
  if (organizationIds.length > 0) {
    await db
      .delete(organization)
      .where(inArray(organization.id, organizationIds))
  }
})

async function createActor(role: "admin" | "user") {
  const id = `${prefix}-${role}`
  await db.insert(user).values({
    id,
    name: id,
    email: `${id}@example.test`,
    emailVerified: true,
    role,
  })
  createdUsers.push(id)
  const token = randomUUID()
  await db.insert(session).values({
    id: `${id}-session`,
    token,
    userId: id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    activeOrganizationId: null,
  })
  const secret = (await getDeesse().auth.$context).options.secret
  const signature = createHmac("sha256", secret).update(token).digest("base64")
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${token}.${signature}`)}`
}

async function rpc(path: string[], input: unknown, cookie: string) {
  return api.request(`/api/v1/rpc/${path.join("/")}`, {
    method: "POST",
    headers: {
      cookie,
      "content-type": "application/json",
    },
    body: JSON.stringify({ json: input }),
  })
}

describe("feature flag pilot authorization", () => {
  it(
    "gates standard users while retaining authorized admin preview",
    { skip: !POSTGRES_READY },
    async () => {
      const adminCookie = await createActor("admin")
      const userCookie = await createActor("user")
      const organizationId = `${prefix}-organization`
      const projectId = `${prefix}-project`
      await db.insert(organization).values({
        id: organizationId,
        name: "Feature flag pilot",
        slug: `${prefix}-org`,
        createdAt: new Date(),
      })
      createdOrganizations.push(organizationId)
      await db.insert(member).values([
        {
          id: `${prefix}-admin-member`,
          organizationId,
          userId: `${prefix}-admin`,
          role: "admin",
          createdAt: new Date(),
        },
        {
          id: `${prefix}-user-member`,
          organizationId,
          userId: `${prefix}-user`,
          role: "owner",
          createdAt: new Date(),
        },
      ])
      await db.insert(githubProject).values({
        id: projectId,
        organizationId,
        repositoryId: `${prefix}-repository`,
        repositoryFullName: "local/managed-databases-pilot",
        repositoryUrl: "https://example.test/local/managed-databases-pilot",
        defaultBranch: "main",
        importedByUserId: `${prefix}-user`,
      })
      createdProjects.push(projectId)

      const initial = await rpc(["featureFlags", "state"], undefined, adminCookie)
      expect(initial.status).toBe(200)
      expect((await initial.json()).json.enabled).toBe(false)

      const adminPreview = await rpc(
        ["featureFlags", "pilotPreview"],
        { projectId },
        adminCookie
      )
      expect(adminPreview.status).toBe(200)

      const standardPreviewWhenOff = await rpc(
        ["featureFlags", "pilotPreview"],
        { projectId },
        userCookie
      )
      expect(standardPreviewWhenOff.status).toBe(403)

      const standardMutation = await rpc(
        ["featureFlags", "update"],
        { enabled: true },
        userCookie
      )
      expect(standardMutation.status).toBe(403)

      const enabled = await rpc(
        ["featureFlags", "update"],
        { enabled: true },
        adminCookie
      )
      expect(enabled.status).toBe(200)
      expect((await enabled.json()).json.enabled).toBe(true)

      const standardPreviewWhenOn = await rpc(
        ["featureFlags", "pilotPreview"],
        { projectId },
        userCookie
      )
      expect(standardPreviewWhenOn.status).toBe(200)

      const disabled = await rpc(
        ["featureFlags", "update"],
        { enabled: false },
        adminCookie
      )
      expect(disabled.status).toBe(200)

      const adminPreviewWhenOff = await rpc(
        ["featureFlags", "pilotPreview"],
        { projectId },
        adminCookie
      )
      expect(adminPreviewWhenOff.status).toBe(200)

      const [staleAdminUser] = await db
        .select()
        .from(user)
        .where(eq(user.id, `${prefix}-admin`))
        .limit(1)
      const [adminSession] = await db
        .select()
        .from(session)
        .where(eq(session.id, `${prefix}-admin-session`))
        .limit(1)
      expect(staleAdminUser).toBeDefined()
      expect(adminSession).toBeDefined()

      await db
        .update(user)
        .set({ role: "user" })
        .where(eq(user.id, `${prefix}-admin`))

      await expect(
        call(
          appRouter.featureFlags.pilotPreview,
          { projectId },
          {
            context: {
              headers: new Headers(),
              user: staleAdminUser,
              session: adminSession,
              requestId: `${prefix}-stale-admin-preview`,
              core: createCoreClient(),
            },
          }
        )
      ).rejects.toMatchObject({ code: "FORBIDDEN" })

      const unrelatedProject = await rpc(
        ["featureFlags", "pilotPreview"],
        { projectId: `${prefix}-unrelated` },
        adminCookie
      )
      expect(unrelatedProject.status).toBe(404)
    }
  )
})

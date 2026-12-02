import { createHmac, randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterEach, describe, expect, it, vi } from "vitest"
import { inject } from "vitest"

const provider = vi.hoisted(() => ({
  projects: [{ id: "prj_vercel_1", name: "site" }],
  listError: null as "authorization" | "request" | null,
}))

vi.mock("@workspace/env/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("@workspace/env/server")>()
  const values = {
    BETTER_AUTH_SECRET: "test-secret-with-at-least-thirty-two-characters",
    VERCEL_CLIENT_ID: "vercel-client",
    VERCEL_CLIENT_SECRET: "vercel-secret",
    VERCEL_INTEGRATION_SLUG: "deessejs",
    APP_URL: "https://app.example.test",
  }
  const serverEnv = new Proxy(original.serverEnv, {
    get(target, key, receiver) {
      if (key in values) return values[key as keyof typeof values]
      return Reflect.get(target, key, receiver)
    },
  })
  return { ...original, serverEnv }
})

vi.mock("../../../src/core/integrations/vercel.js", () => {
  class VercelAuthorizationError extends Error {}
  class VercelRequestError extends Error {}

  return {
    VercelAuthorizationError,
    VercelRequestError,
    createVercelConnector: () => ({
      provider: "vercel",
      async listProjects() {
        if (provider.listError === "authorization") {
          throw new VercelAuthorizationError("revoked")
        }
        if (provider.listError === "request") {
          throw new VercelRequestError("unavailable")
        }
        return provider.projects
      },
    }),
    exchangeVercelAuthorizationCode: async () => ({
      access_token: "one-time-token",
      installation_id: "icfg_test",
      team_id: "team_test",
      user_id: "vercel_user_test",
    }),
    requestVercelInstallationToken: async () => "short-lived-token",
    identifyVercelAccount: async () => ({
      accountId: "team_test",
      accountName: "Test Team",
    }),
  }
})

import { auth } from "@workspace/auth"
import { db } from "@workspace/database"
import {
  githubProject,
  member,
  organization,
  session,
  user,
  vercelOrganizationConnection,
  vercelProjectMapping,
} from "@workspace/database/schema"
import { api } from "../../../src/index.js"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"
const createdUsers: string[] = []
const createdOrganizations: string[] = []

const uniqueId = (prefix: string) => `${prefix}-${randomUUID()}`

const cookieFor = async (token: string) => {
  const signature = createHmac("sha256", (await auth.$context).options.secret)
    .update(token)
    .digest("base64")
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${token}.${signature}`)}`
}

const createActor = async () => {
  const id = uniqueId("vercel-user")
  await db.insert(user).values({
    id,
    name: id,
    email: `${id}@example.com`,
    emailVerified: true,
  })
  createdUsers.push(id)
  const token = uniqueId("vercel-session-token")
  await db.insert(session).values({
    id: uniqueId("vercel-session"),
    token,
    userId: id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })
  return { id, cookie: await cookieFor(token) }
}

const createOrganization = async () => {
  const id = uniqueId("vercel-org")
  const slug = uniqueId("vercel-org-slug")
  await db.insert(organization).values({ id, name: id, slug, createdAt: new Date() })
  createdOrganizations.push(id)
  return { id, slug }
}

const addMember = async (organizationId: string, userId: string, role: string) => {
  await db.insert(member).values({
    id: uniqueId("vercel-member"),
    organizationId,
    userId,
    role,
    createdAt: new Date(),
  })
}

const addProject = async (organizationId: string, importedByUserId: string) => {
  const id = uniqueId("github-project")
  await db.insert(githubProject).values({
    id,
    organizationId,
    repositoryId: uniqueId("repository"),
    repositoryFullName: "acme/site",
    repositoryUrl: "https://github.com/acme/site",
    isPrivate: false,
    defaultBranch: "main",
    configurationPath: "deesse.json",
    importedByUserId,
    importedAt: new Date(),
  })
  return id
}

const connectVercel = async (organizationId: string, userId: string) => {
  await db.insert(vercelOrganizationConnection).values({
    id: uniqueId("vercel-connection"),
    organizationId,
    configurationId: uniqueId("icfg"),
    teamId: "team_test",
    accountId: "team_test",
    accountName: "Test Team",
    linkedByUserId: userId,
  })
}

type RpcResult = { status: number; body: Record<string, unknown> }
const rpc = async (
  path: string[],
  data: unknown,
  cookie?: string
): Promise<RpcResult> => {
  const headers: Record<string, string> = { "content-type": "application/json" }
  if (cookie) headers.cookie = cookie
  const response = await api.request(`/api/v1/rpc/${path.join("/")}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ json: data }),
  })
  return {
    status: response.status,
    body: (await response.json()) as Record<string, unknown>,
  }
}

afterEach(async () => {
  provider.listError = null
  provider.projects = [{ id: "prj_vercel_1", name: "site" }]
  const users = createdUsers.splice(0)
  const organizations = createdOrganizations.splice(0)
  if (users.length > 0) {
    const memberships = await db
      .select({ id: organization.id })
      .from(organization)
      .innerJoin(member, eq(member.organizationId, organization.id))
      .where(inArray(member.userId, users))
    for (const row of memberships) organizations.push(row.id)
    await db.delete(user).where(inArray(user.id, users))
  }
  if (organizations.length > 0) {
    await db.delete(organization).where(inArray(organization.id, organizations))
  }
})

describe.skipIf(!POSTGRES_READY)("Vercel API integration", () => {
  it("limits project listing to managing roles while members retain read-only mapping access", async () => {
    const owner = await createActor()
    const ordinaryMember = await createActor()
    const org = await createOrganization()
    await addMember(org.id, owner.id, "owner")
    await addMember(org.id, ordinaryMember.id, "member")
    await connectVercel(org.id, owner.id)
    const projectId = await addProject(org.id, owner.id)
    await db.insert(vercelProjectMapping).values({
      id: uniqueId("vercel-map"),
      organizationId: org.id,
      projectId,
      vercelProjectId: "prj_vercel_1",
      vercelProjectName: "site",
      updatedByUserId: owner.id,
    })

    const denied = await rpc(
      ["vercel", "listProjects"],
      { slug: org.slug },
      ordinaryMember.cookie
    )
    expect(denied.status).toBe(403)

    const allowed = await rpc(
      ["vercel", "listProjects"],
      { slug: org.slug },
      owner.cookie
    )
    expect(allowed.status).toBe(200)
    expect(allowed.body.json).toEqual({ projects: provider.projects })

    provider.listError = "authorization"
    const revoked = await rpc(
      ["vercel", "listProjects"],
      { slug: org.slug },
      owner.cookie
    )
    expect(revoked.status).toBe(409)
    provider.listError = "request"
    const unavailable = await rpc(
      ["vercel", "listProjects"],
      { slug: org.slug },
      owner.cookie
    )
    expect(unavailable.status).toBe(502)
    provider.listError = null

    const readOnly = await rpc(
      ["vercel", "mapping"],
      { slug: org.slug, projectId },
      ordinaryMember.cookie
    )
    expect(readOnly.status).toBe(200)
    expect(readOnly.body.json).toMatchObject({
      mapping: { vercelProjectId: "prj_vercel_1", vercelProjectName: "site" },
      canManage: false,
    })
  })

  it("validates project ownership, provider access, and duplicate mappings", async () => {
    const owner = await createActor()
    const org = await createOrganization()
    const otherOrg = await createOrganization()
    await addMember(org.id, owner.id, "admin")
    await addMember(otherOrg.id, owner.id, "owner")
    await connectVercel(org.id, owner.id)
    const firstProject = await addProject(org.id, owner.id)
    const secondProject = await addProject(org.id, owner.id)
    const foreignProject = await addProject(otherOrg.id, owner.id)

    const adminCanList = await rpc(
      ["vercel", "listProjects"],
      { slug: org.slug },
      owner.cookie
    )
    expect(adminCanList.status).toBe(200)

    const foreign = await rpc(
      ["vercel", "setMapping"],
      { slug: org.slug, projectId: foreignProject, vercelProjectId: "prj_vercel_1" },
      owner.cookie
    )
    expect(foreign.status).toBe(404)

    const inaccessible = await rpc(
      ["vercel", "setMapping"],
      { slug: org.slug, projectId: firstProject, vercelProjectId: "prj_missing" },
      owner.cookie
    )
    expect(inaccessible.status).toBe(404)

    const saved = await rpc(
      ["vercel", "setMapping"],
      { slug: org.slug, projectId: firstProject, vercelProjectId: "prj_vercel_1" },
      owner.cookie
    )
    expect(saved.status).toBe(200)

    const duplicate = await rpc(
      ["vercel", "setMapping"],
      { slug: org.slug, projectId: secondProject, vercelProjectId: "prj_vercel_1" },
      owner.cookie
    )
    expect(duplicate.status).toBe(409)
  })

  it("disconnects locally and consumes a successful OAuth state once", async () => {
    const owner = await createActor()
    const org = await createOrganization()
    await addMember(org.id, owner.id, "owner")
    const projectId = await addProject(org.id, owner.id)

    const start = await api.request(
      `/api/v1/vercel/oauth/start?slug=${encodeURIComponent(org.slug)}`,
      { headers: { cookie: owner.cookie } }
    )
    expect(start.status).toBe(302)
    const installUrl = new URL(start.headers.get("location") ?? "")
    expect(installUrl.hostname).toBe("vercel.com")
    const state = installUrl.searchParams.get("state")
    const stateCookie = start.headers.get("set-cookie")?.split(";")[0]
    expect(state).toBeTruthy()
    expect(stateCookie).toContain("deesse_vercel_oauth=")

    const callback = () =>
      api.request(
        `/api/v1/vercel/oauth/callback?${new URLSearchParams({ state: state ?? "", code: "code" })}`,
        { headers: { cookie: `${owner.cookie}; ${stateCookie ?? ""}` } }
      )
    const completed = await callback()
    expect(completed.headers.get("location")).toContain("vercelIntegration=connected")

    const replay = await callback()
    expect(replay.headers.get("location")).toContain("/home?")

    const connected = await db
      .select({ id: vercelOrganizationConnection.id })
      .from(vercelOrganizationConnection)
      .where(eq(vercelOrganizationConnection.organizationId, org.id))
    expect(connected).toHaveLength(1)

    await db.insert(vercelProjectMapping).values({
      id: uniqueId("vercel-map"),
      organizationId: org.id,
      projectId,
      vercelProjectId: "prj_vercel_1",
      vercelProjectName: "site",
      updatedByUserId: owner.id,
    })
    const disconnected = await rpc(
      ["vercel", "disconnect"],
      { slug: org.slug },
      owner.cookie
    )
    expect(disconnected.status).toBe(200)

    const remainingConnections = await db
      .select({ id: vercelOrganizationConnection.id })
      .from(vercelOrganizationConnection)
      .where(eq(vercelOrganizationConnection.organizationId, org.id))
    const remainingMappings = await db
      .select({ id: vercelProjectMapping.id })
      .from(vercelProjectMapping)
      .where(eq(vercelProjectMapping.organizationId, org.id))
    expect(remainingConnections).toHaveLength(0)
    expect(remainingMappings).toHaveLength(0)
  })
})

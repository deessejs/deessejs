import { createHmac, randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterEach, describe, expect, it, inject } from "vitest"

import { getDeesse } from "@workspace/deesse"
import { db, githubProject } from "@workspace/database"
import { member, organization, session, user } from "@workspace/database/schema"

import { apiHost as api } from "../../../src/host.js"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"
const createdUsers: string[] = []
const createdOrganizations: string[] = []

afterEach(async () => {
  if (createdUsers.length > 0) {
    await db.delete(user).where(inArray(user.id, createdUsers.splice(0)))
  }
  if (createdOrganizations.length > 0) {
    await db
      .delete(organization)
      .where(inArray(organization.id, createdOrganizations.splice(0)))
  }
})

async function createActor(role: string, organizationId: string) {
  const id = randomUUID()
  const token = randomUUID()
  const email = `${id}@example.test`
  await db.insert(user).values({ id, name: id, email, emailVerified: true })
  createdUsers.push(id)
  await db.insert(member).values({
    id: randomUUID(),
    organizationId,
    userId: id,
    role,
    createdAt: new Date(),
  })
  await db.insert(session).values({
    id: randomUUID(),
    token,
    userId: id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })
  const secret = (await getDeesse().auth.$context).options.secret
  const signature = createHmac("sha256", secret).update(token).digest("base64")
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${token}.${signature}`)}`
}

async function rpc(path: string[], data: unknown, cookie: string) {
  return api.request(`/api/v1/rpc/${path.join("/")}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie,
      origin: "https://app.deessejs.com",
    },
    body: JSON.stringify({ json: data }),
  })
}

describe.skipIf(!POSTGRES_READY)("project General settings", () => {
  it("does not reveal a project that belongs to another organization", async () => {
    const organizationA = randomUUID()
    const organizationB = randomUUID()
    const slugA = `projects-a-${randomUUID()}`
    const slugB = `projects-b-${randomUUID()}`
    const projectIdB = randomUUID()

    await db.insert(organization).values([
      {
        id: organizationA,
        name: "Project list organization A",
        slug: slugA,
        createdAt: new Date(),
      },
      {
        id: organizationB,
        name: "Project list organization B",
        slug: slugB,
        createdAt: new Date(),
      },
    ])
    createdOrganizations.push(organizationA, organizationB)
    const memberCookie = await createActor("member", organizationA)
    await db.insert(githubProject).values({
      id: projectIdB,
      organizationId: organizationB,
      repositoryId: "github-repository-private-b",
      repositoryFullName: "private-b/project",
      repositoryUrl: "https://github.com/private-b/project",
      isPrivate: true,
      defaultBranch: "main",
      configurationPath: "deesse.json",
    })

    const list = await rpc(
      ["githubApp", "projects", "list"],
      { slug: slugA },
      memberCookie
    )
    expect(list.status).toBe(200)
    await expect(list.json()).resolves.toMatchObject({ json: { projects: [] } })

    const foreignProject = await rpc(
      ["githubApp", "projects", "get"],
      { slug: slugA, projectId: projectIdB },
      memberCookie
    )
    const missingProject = await rpc(
      ["githubApp", "projects", "get"],
      { slug: slugA, projectId: randomUUID() },
      memberCookie
    )
    expect(foreignProject.status).toBe(404)
    expect(missingProject.status).toBe(404)
    await expect(foreignProject.json()).resolves.toEqual(await missingProject.json())
  })

  it("restricts rename to organization managers and preserves project identity", async () => {
    const orgId = randomUUID()
    const slug = `settings-${randomUUID()}`
    const projectId = randomUUID()
    const repositoryUrl = "https://github.com/acme/original"
    await db.insert(organization).values({
      id: orgId,
      name: "Project settings fixture",
      slug,
      createdAt: new Date(),
    })
    createdOrganizations.push(orgId)
    const ownerCookie = await createActor("owner", orgId)
    const adminCookie = await createActor("admin", orgId)
    const memberCookie = await createActor("member", orgId)

    await db.insert(githubProject).values({
      id: projectId,
      organizationId: orgId,
      repositoryId: "github-repository-123",
      repositoryFullName: "acme/original",
      repositoryUrl,
      isPrivate: false,
      defaultBranch: "main",
      configurationPath: "config/deesse.json",
    })

    const rename = await rpc(
      ["githubApp", "projects", "updateDisplayName"],
      { slug, projectId, displayName: "Platform Console" },
      ownerCookie
    )
    expect(rename.status).toBe(200)

    const memberRename = await rpc(
      ["githubApp", "projects", "updateDisplayName"],
      { slug, projectId, displayName: "Member Rename" },
      memberCookie
    )
    expect(memberRename.status).toBe(403)

    const invalidRename = await rpc(
      ["githubApp", "projects", "updateDisplayName"],
      { slug, projectId, displayName: "x".repeat(81) },
      ownerCookie
    )
    expect(invalidRename.status).toBe(400)

    const clear = await rpc(
      ["githubApp", "projects", "updateDisplayName"],
      { slug, projectId, displayName: null },
      adminCookie
    )
    expect(clear.status).toBe(200)

    const read = await rpc(
      ["githubApp", "projects", "get"],
      { slug, projectId },
      memberCookie
    )
    expect(read.status).toBe(200)
    const payload = (await read.json()) as {
      json: {
        project: { id: string; name: string; displayName: string | null }
      }
    }
    expect(payload.json.project).toMatchObject({
      id: projectId,
      name: "original",
      displayName: null,
    })

    const [persisted] = await db
      .select()
      .from(githubProject)
      .where(eq(githubProject.id, projectId))
    expect(persisted).toMatchObject({
      id: projectId,
      organizationId: orgId,
      repositoryId: "github-repository-123",
      repositoryFullName: "acme/original",
      repositoryUrl,
      configurationPath: "config/deesse.json",
      displayName: null,
    })
  })
})

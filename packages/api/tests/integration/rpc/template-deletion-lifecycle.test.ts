/**
 * @testClass integration
 * @database postgres
 */
import { createHmac, randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterEach, describe, expect, inject, it } from "vitest"
import { auth } from "@workspace/auth"
import { db } from "@workspace/database"
import {
  member,
  organization,
  session,
  templatePublications,
  templates,
  user,
} from "@workspace/database/schema"
import { api } from "../../../../api-host/src/index.ts"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"
const createdUsers: string[] = []
const createdOrganizations: string[] = []
const createdTemplates: string[] = []
const createdPublications: string[] = []

const authSecret = async () => (await auth.$context).options.secret

async function actor(role: "user" | "admin" = "user") {
  const id = `template-delete-user-${randomUUID()}`
  await db.insert(user).values({
    id,
    name: id,
    email: `${id}@example.com`,
    emailVerified: true,
    role,
  })
  createdUsers.push(id)
  const token = randomUUID()
  await db.insert(session).values({
    id: randomUUID(),
    token,
    userId: id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    activeOrganizationId: null,
  })
  const signature = createHmac("sha256", await authSecret())
    .update(token)
    .digest("base64")
  return {
    id,
    cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${token}.${signature}`)}`,
  }
}

async function orgFixture(name: string) {
  const id = `template-delete-org-${randomUUID()}`
  const slug = `template-delete-${randomUUID().slice(0, 8)}`
  await db.insert(organization).values({
    id,
    name,
    slug,
    createdAt: new Date(),
  })
  createdOrganizations.push(id)
  return { id, slug }
}

async function addMember(organizationId: string, userId: string, role: string) {
  await db.insert(member).values({
    id: randomUUID(),
    organizationId,
    userId,
    role,
    createdAt: new Date(),
  })
}

async function managedTemplate(input: {
  organizationId?: string
  ownerType: "organization" | "platform"
}) {
  const id = randomUUID()
  await db.insert(templates).values({
    id,
    slug: `template-delete-${randomUUID().slice(0, 8)}`,
    ownerType: input.ownerType,
    organizationId: input.organizationId ?? null,
    name: "Synthetic managed draft",
    sourceType: "managed",
    category: "saas",
    owner: null,
    repo: null,
    access: "free",
  })
  createdTemplates.push(id)
  return id
}

async function publicationFixture(input: {
  templateId: string
  organizationId: string
  submittedBy: string
  publicationState: "current" | "removed"
}) {
  const id = randomUUID()
  await db.insert(templatePublications).values({
    id,
    templateId: input.templateId,
    organizationId: input.organizationId,
    organizationSlug: "synthetic-org",
    organizationName: "Synthetic organization",
    submittedBy: input.submittedBy,
    reviewStatus: "approved",
    publicationState: input.publicationState,
    sourceCommit: "a".repeat(40),
    slug: `template-delete-${randomUUID().slice(0, 8)}`,
    name: "Synthetic frozen publication",
    description: "Synthetic fixture",
    owner: "synthetic",
    repo: "synthetic",
    category: "saas",
    license: "MIT",
    repositoryName: "synthetic",
    canonicalUrl: "https://github.com/synthetic/synthetic",
    distributionRightsConfirmed: true,
  })
  createdPublications.push(id)
}

async function rpc(path: string[], data: unknown, cookie?: string) {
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

const errorCode = (body: Record<string, unknown>) =>
  (body.json as { code?: string } | undefined)?.code

afterEach(async () => {
  const publications = createdPublications.splice(0)
  if (publications.length > 0) {
    await db
      .delete(templatePublications)
      .where(inArray(templatePublications.id, publications))
  }
  const templatesToDelete = createdTemplates.splice(0)
  if (templatesToDelete.length > 0) {
    await db.delete(templates).where(inArray(templates.id, templatesToDelete))
  }
  const users = createdUsers.splice(0)
  const organizations = createdOrganizations.splice(0)
  if (users.length > 0) {
    const memberships = await db
      .select({ organizationId: member.organizationId })
      .from(member)
      .where(inArray(member.userId, users))
    organizations.push(...memberships.map((row) => row.organizationId))
    await db.delete(user).where(inArray(user.id, users))
  }
  if (organizations.length > 0) {
    await db
      .delete(organization)
      .where(inArray(organization.id, [...new Set(organizations)]))
  }
})

describe("permanent template draft deletion", () => {
  if (!POSTGRES_READY) {
    it.skip("requires Postgres", () => {})
  } else {
    it("scopes organization deletion, rejects non-managers, and deletes an eligible draft once", async () => {
      const owner = await actor()
      const memberActor = await actor()
      const ownOrg = await orgFixture("Synthetic owner organization")
      const foreignOrg = await orgFixture("Synthetic foreign organization")
      await addMember(ownOrg.id, owner.id, "owner")
      await addMember(ownOrg.id, memberActor.id, "member")
      const foreignTemplate = await managedTemplate({
        ownerType: "organization",
        organizationId: foreignOrg.id,
      })
      const ownedTemplate = await managedTemplate({
        ownerType: "organization",
        organizationId: ownOrg.id,
      })

      const denied = await rpc(
        ["organization", "templates", "permanentlyDeleteDraft"],
        { organizationSlug: ownOrg.slug, templateId: ownedTemplate },
        memberActor.cookie
      )
      expect(denied.status).toBe(403)

      const foreign = await rpc(
        ["organization", "templates", "permanentlyDeleteDraft"],
        { organizationSlug: ownOrg.slug, templateId: foreignTemplate },
        owner.cookie
      )
      expect(foreign.status).toBe(404)

      const attempts = await Promise.all([
        rpc(
          ["organization", "templates", "permanentlyDeleteDraft"],
          { organizationSlug: ownOrg.slug, templateId: ownedTemplate },
          owner.cookie
        ),
        rpc(
          ["organization", "templates", "permanentlyDeleteDraft"],
          { organizationSlug: ownOrg.slug, templateId: ownedTemplate },
          owner.cookie
        ),
      ])
      expect(attempts.map((result) => result.status).sort()).toEqual([200, 404])
      const retry = await rpc(
        ["organization", "templates", "permanentlyDeleteDraft"],
        { organizationSlug: ownOrg.slug, templateId: ownedTemplate },
        owner.cookie
      )
      expect(retry.status).toBe(404)

      const [foreignStillExists] = await db
        .select({ id: templates.id })
        .from(templates)
        .where(eq(templates.id, foreignTemplate))
      expect(foreignStillExists?.id).toBe(foreignTemplate)
    })

    it.each(["current", "removed"] as const)(
      "preserves a draft with a %s publication record",
      async (publicationState) => {
        const owner = await actor()
        const org = await orgFixture("Synthetic publication organization")
        await addMember(org.id, owner.id, "owner")
        const templateId = await managedTemplate({
          ownerType: "organization",
          organizationId: org.id,
        })
        await publicationFixture({
          templateId,
          organizationId: org.id,
          submittedBy: owner.id,
          publicationState,
        })

        const result = await rpc(
          ["organization", "templates", "permanentlyDeleteDraft"],
          { organizationSlug: org.slug, templateId },
          owner.cookie
        )
        expect(result.status).toBe(409)
        expect(errorCode(result.body)).toBe("TEMPLATE_DELETE_UNAVAILABLE")
        const [stillExists] = await db
          .select({ id: templates.id })
          .from(templates)
          .where(eq(templates.id, templateId))
        expect(stillExists?.id).toBe(templateId)
      }
    )

    it("allows an administrator to delete only an isolated platform draft", async () => {
      const ordinaryUser = await actor()
      const admin = await actor("admin")
      const templateId = await managedTemplate({ ownerType: "platform" })

      const denied = await rpc(
        ["admin", "templates", "permanentlyDeleteDraft"],
        { id: templateId },
        ordinaryUser.cookie
      )
      expect(denied.status).toBe(403)

      const deleted = await rpc(
        ["admin", "templates", "permanentlyDeleteDraft"],
        { id: templateId },
        admin.cookie
      )
      expect(deleted.status).toBe(200)
      const retry = await rpc(
        ["admin", "templates", "permanentlyDeleteDraft"],
        { id: templateId },
        admin.cookie
      )
      expect(retry.status).toBe(404)
    })
  }
})

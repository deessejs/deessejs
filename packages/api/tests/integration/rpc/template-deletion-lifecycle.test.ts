/**
 * @testClass integration
 * @database postgres
 */
import { createHmac, randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterEach, describe, expect, inject, it } from "vitest"
import { getDeesse } from "@workspace/deesse"
import { db } from "@workspace/database"
import type { ObjectStorage } from "@workspace/storage"
import { setManagedReleaseStorageForTests } from "@workspace/core/managed-releases/storage"
import {
  member,
  organization,
  session,
  templatePublications,
  managedReleases,
  templates,
  user,
} from "@workspace/database/schema"
import { apiHost as api } from "../../../src/host.js"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"
const createdUsers: string[] = []
const createdOrganizations: string[] = []
const createdTemplates: string[] = []
const createdPublications: string[] = []
const createdReleases: string[] = []
const fakeStorage: ObjectStorage = {
  async copyObject() {},
  async createDownloadUrl({ key }) { return `https://r2.invalid/${key}` },
  async createUploadUrl({ key }) { return `https://upload.invalid/${key}` },
  async deleteObject() {},
  async getObject() { return {} },
  async headObject() { return {} },
  async putObject() {},
}
const fakeReleaseStorage = { staging: fakeStorage, sealed: fakeStorage }

const authSecret = async () => (await getDeesse().auth.$context).options.secret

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
  publicationState: "current" | "removed" | "unpublished"
  reviewStatus?: "approved" | "pending"
}) {
  const id = randomUUID()
  await db.insert(templatePublications).values({
    id,
    templateId: input.templateId,
    organizationId: input.organizationId,
    organizationSlug: "synthetic-org",
    organizationName: "Synthetic organization",
    submittedBy: input.submittedBy,
    reviewStatus: input.reviewStatus ?? "approved",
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
  return id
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
  setManagedReleaseStorageForTests(undefined)
  const releases = createdReleases.splice(0)
  if (releases.length > 0) {
    await db
      .delete(managedReleases)
      .where(inArray(managedReleases.id, releases))
  }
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

    it("archives an organization template idempotently and removes every public path", async () => {
      const owner = await actor()
      const memberActor = await actor()
      const org = await orgFixture("Synthetic archive organization")
      const foreignOrg = await orgFixture("Synthetic foreign archive organization")
      await addMember(org.id, owner.id, "owner")
      await addMember(org.id, memberActor.id, "member")
      const templateId = await managedTemplate({
        ownerType: "organization",
        organizationId: org.id,
      })
      const foreignTemplateId = await managedTemplate({
        ownerType: "organization",
        organizationId: foreignOrg.id,
      })
      const currentPublicationId = await publicationFixture({
        templateId,
        organizationId: org.id,
        submittedBy: owner.id,
        publicationState: "current",
      })
      const pendingPublicationId = await publicationFixture({
        templateId,
        organizationId: org.id,
        submittedBy: owner.id,
        publicationState: "unpublished",
        reviewStatus: "pending",
      })
      const input = { organizationSlug: org.slug, templateId }

      const denied = await rpc(
        ["organization", "templates", "archive"],
        input,
        memberActor.cookie
      )
      expect(denied.status).toBe(403)
      expect(
        (
          await rpc(
            ["organization", "templates", "archive"],
            { ...input, templateId: foreignTemplateId },
            owner.cookie
          )
        ).status
      ).toBe(404)

      const [first, retry] = await Promise.all([
        rpc(["organization", "templates", "archive"], input, owner.cookie),
        rpc(["organization", "templates", "archive"], input, owner.cookie),
      ])
      expect(first.status).toBe(200)
      expect(retry.status).toBe(200)

      const orgList = await rpc(
        ["organization", "templates", "list"],
        { organizationSlug: org.slug },
        owner.cookie
      )
      expect(
        (orgList.body.json as { templates: Array<{ id: string }> }).templates
          .some((template) => template.id === templateId)
      ).toBe(false)

      const communityList = await rpc(
        ["templates", "community", "list"],
        null
      )
      const publication = await db
        .select({ slug: templatePublications.slug })
        .from(templatePublications)
        .where(eq(templatePublications.id, currentPublicationId))
      const templateSlug = publication[0]?.slug
      expect(templateSlug).toBeDefined()
      expect(
        (communityList.body.json as { templates: Array<{ slug: string }> })
          .templates.some(
            (template) => template.slug === `@${org.slug}/${templateSlug}`
          )
      ).toBe(false)
      expect(
        (
          await rpc(["templates", "community", "detail"], {
            organizationSlug: org.slug,
            templateSlug,
          })
        ).body.json
      ).toBeNull()
      expect(
        (
          await rpc(["templates", "community", "resolve"], {
            address: `@${org.slug}/${templateSlug}`,
          })
        ).body.json
      ).toBeNull()

      const [archived] = await db
        .select({ archivedAt: templates.archivedAt, archivedBy: templates.archivedBy })
        .from(templates)
        .where(eq(templates.id, templateId))
      expect(archived?.archivedAt).toBeInstanceOf(Date)
      expect(archived?.archivedBy).toBe(owner.id)
      const savedPublications = await db
        .select({
          id: templatePublications.id,
          reviewStatus: templatePublications.reviewStatus,
          publicationState: templatePublications.publicationState,
          removedBy: templatePublications.removedBy,
          removalReason: templatePublications.removalReason,
          name: templatePublications.name,
        })
        .from(templatePublications)
        .where(inArray(templatePublications.id, [currentPublicationId, pendingPublicationId]))
      expect(savedPublications).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: currentPublicationId,
            reviewStatus: "approved",
            publicationState: "removed",
            removedBy: owner.id,
            removalReason: "Template deleted by an organization manager.",
            name: "Synthetic frozen publication",
          }),
          expect.objectContaining({
            id: pendingPublicationId,
            reviewStatus: "withdrawn",
            publicationState: "unpublished",
            name: "Synthetic frozen publication",
          }),
        ])
      )
    })

    it("archives platform templates for admins and blocks later catalog and release resolution", async () => {
      const ordinaryUser = await actor()
      const admin = await actor("admin")
      const templateId = await managedTemplate({ ownerType: "platform" })
      const [row] = await db
        .select({ slug: templates.slug })
        .from(templates)
        .where(eq(templates.id, templateId))
      const slug = row?.slug
      if (!slug) throw new Error("Synthetic template was not inserted.")
      const releaseId = randomUUID()
      await db.insert(managedReleases).values({
        id: releaseId,
        kind: "template",
        ownerType: "platform",
        organizationId: null,
        templateId,
        blockPublicationId: null,
        slug,
        version: "1.0.0",
        archiveKey: `synthetic/${releaseId}.tar.gz`,
        digest: "a".repeat(64),
        descriptorDigest: "b".repeat(64),
        previewKey: null,
        archiveSize: 1,
        publishedBy: admin.id,
      })
      createdReleases.push(releaseId)

      const denied = await rpc(
        ["admin", "templates", "archive"],
        { id: templateId },
        ordinaryUser.cookie
      )
      expect(denied.status).toBe(403)
      const [first, retry] = await Promise.all([
        rpc(["admin", "templates", "archive"], { id: templateId }, admin.cookie),
        rpc(["admin", "templates", "archive"], { id: templateId }, admin.cookie),
      ])
      expect(first.status).toBe(200)
      expect(retry.status).toBe(200)

      setManagedReleaseStorageForTests(fakeReleaseStorage)
      const list = await rpc(["templates", "list"], null)
      expect(list.status).toBe(200)
      expect(list.body.json).toEqual(
        expect.objectContaining({ templates: expect.any(Array) })
      )
      expect(
        (list.body.json as { templates: Array<{ slug: string }> }).templates
          .some((template) => template.slug === row?.slug)
      ).toBe(false)
      expect((await rpc(["templates", "detail"], { slug })).body.json).toBeNull()
      expect((await rpc(["templates", "resolve"], { slug })).body.json).toBeNull()
      expect(
        (await rpc(["managedReleases", "resolve"], {
          kind: "template",
          slug,
        })).body.json
      ).toMatchObject({ release: null })
      const [retainedRelease] = await db
        .select({ id: managedReleases.id, status: managedReleases.status })
        .from(managedReleases)
        .where(eq(managedReleases.id, releaseId))
      expect(retainedRelease).toEqual({ id: releaseId, status: "ready" })
      setManagedReleaseStorageForTests(fakeReleaseStorage)
      const adminList = await rpc(["admin", "templates", "list"], null, admin.cookie)
      expect(
        (adminList.body.json as { templates: Array<{ id: string }> }).templates
          .some((template) => template.id === templateId)
      ).toBe(false)
    })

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

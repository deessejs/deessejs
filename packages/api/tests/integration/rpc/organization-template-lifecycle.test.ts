/**
 * @testClass integration
 * @database postgres
 *
 * Exercise the authenticated organization unpublish path against isolated
 * synthetic rows. No existing organization or template data is touched.
 */
import { createHmac, randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { describe, expect, inject, it } from "vitest"
import { getDeesse } from "@workspace/deesse"
import { db } from "@workspace/database"
import {
  member,
  organization,
  session,
  templatePublications,
  templates,
  user,
} from "@workspace/database/schema"
import { apiHost as api } from "../../../src/host.js"

const POSTGRES_READY = inject("postgres:ready") === true
const SESSION_COOKIE_NAME = "better-auth.session_token"

async function createActor(role = "owner") {
  const suffix = randomUUID()
  const userId = `template-lifecycle-user-${suffix}`
  const organizationId = `template-lifecycle-org-${suffix}`
  const organizationSlug = `lifecycle-${suffix.slice(0, 8)}`
  const token = randomUUID()
  const context = await getDeesse().auth.$context
  const signature = createHmac("sha256", context.options.secret)
    .update(token)
    .digest("base64")

  await db.insert(user).values({
    id: userId,
    name: userId,
    email: `${userId}@example.com`,
    emailVerified: true,
  })
  await db.insert(organization).values({
    id: organizationId,
    name: organizationId,
    slug: organizationSlug,
    createdAt: new Date(),
  })
  await db.insert(member).values({
    id: `template-lifecycle-member-${suffix}`,
    organizationId,
    userId,
    role,
    createdAt: new Date(),
  })
  await db.insert(session).values({
    id: `template-lifecycle-session-${suffix}`,
    token,
    userId,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })

  return {
    userId,
    organizationId,
    organizationSlug,
    cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(`${token}.${signature}`)}`,
  }
}

describe("organization template unpublish", () => {
  if (!POSTGRES_READY) {
    it.skip("requires Postgres", () => {})
  } else {
    it("restricts by manager and organization, hides removed publications, and preserves both records", async () => {
      const owner = await createActor("owner")
      const viewer = await createActor("member")
      const otherOwner = await createActor("admin")
      const templateId = randomUUID()
      const foreignTemplateId = randomUUID()
      const publicationId = randomUUID()
      const templateSlug = `lifecycle-${randomUUID().slice(0, 8)}`
      const foreignTemplateSlug = `foreign-${randomUUID().slice(0, 8)}`

      await db.insert(member).values({
        id: `template-lifecycle-viewer-${randomUUID()}`,
        organizationId: owner.organizationId,
        userId: viewer.userId,
        role: "member",
        createdAt: new Date(),
      })

      await db.insert(templates).values({
        id: templateId,
        ownerType: "organization",
        organizationId: owner.organizationId,
        slug: templateSlug,
        name: "Working name before unpublish",
        owner: "fixture-owner",
        repo: "fixture-repository",
        sourceType: "github",
        category: "saas",
      })
      await db.insert(templatePublications).values({
        id: publicationId,
        templateId,
        organizationId: owner.organizationId,
        organizationSlug: owner.organizationSlug,
        organizationName: owner.organizationId,
        submittedBy: owner.userId,
        reviewStatus: "approved",
        publicationState: "current",
        sourceCommit: "a".repeat(40),
        slug: templateSlug,
        name: "Reviewed publication name",
        description: "Synthetic published fixture",
        owner: "fixture-owner",
        repo: "fixture-repository",
        category: "saas",
        license: "MIT",
        repositoryName: "fixture-repository",
        canonicalUrl: "https://github.com/fixture-owner/fixture-repository",
        readme: "# Reviewed snapshot",
        distributionRightsConfirmed: true,
      })
      await db.insert(templates).values({
        id: foreignTemplateId,
        ownerType: "organization",
        organizationId: otherOwner.organizationId,
        slug: foreignTemplateSlug,
        name: "Foreign organization template",
        owner: "fixture-owner",
        repo: "foreign-repository",
        sourceType: "github",
        category: "saas",
      })

      try {
        const request = (
          actor: { cookie: string },
          input: Record<string, string>
        ) =>
          api.request("/api/v1/rpc/organization/templates/unpublish", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              cookie: actor.cookie,
            },
            body: JSON.stringify({
              json: input,
              path: ["organization", "templates", "unpublish"],
            }),
          })

        const input = {
          organizationSlug: owner.organizationSlug,
          templateId,
          publicationId,
        }
        const viewerResponse = await request(viewer, input)
        expect(viewerResponse.status).toBe(403)

        const foreignResponse = await request(owner, {
          ...input,
          templateId: foreignTemplateId,
        })
        expect(foreignResponse.status).toBe(403)

        const [beforeTemplate] = await db
          .update(templates)
          .set({ name: "Edited working template" })
          .where(eq(templates.id, templateId))
          .returning({ id: templates.id })
        expect(beforeTemplate?.id).toBe(templateId)

        const [first, retry] = await Promise.all([
          request(owner, input),
          request(owner, input),
        ])
        expect(first.status).toBe(200)
        expect(retry.status).toBe(200)
        expect((await first.json()).json).toEqual({
          id: publicationId,
          publicationState: "removed",
        })
        expect((await retry.json()).json).toEqual({
          id: publicationId,
          publicationState: "removed",
        })

        const communityInput = (path: string[], data: Record<string, string>) =>
          api.request(`/api/v1/rpc/${path.join("/")}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ json: data, path }),
          })
        const [listResponse, detailResponse, resolveResponse] =
          await Promise.all([
            api.request("/api/v1/rpc/templates/community/list", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                data: null,
                path: ["templates", "community", "list"],
              }),
            }),
            communityInput(["templates", "community", "detail"], {
              organizationSlug: owner.organizationSlug,
              templateSlug,
            }),
            communityInput(["templates", "community", "resolve"], {
              address: `@${owner.organizationSlug}/${templateSlug}`,
            }),
          ])
        expect(listResponse.status).toBe(200)
        expect(
          (await listResponse.json()).json.templates.some(
            (template: { slug: string }) =>
              template.slug === `@${owner.organizationSlug}/${templateSlug}`
          )
        ).toBe(false)
        expect((await detailResponse.json()).json).toBeNull()
        expect((await resolveResponse.json()).json).toBeNull()

        const [savedTemplate] = await db
          .select({ name: templates.name })
          .from(templates)
          .where(eq(templates.id, templateId))
        const [savedPublication] = await db
          .select({
            name: templatePublications.name,
            readme: templatePublications.readme,
            reviewStatus: templatePublications.reviewStatus,
            publicationState: templatePublications.publicationState,
            removedBy: templatePublications.removedBy,
            removedAt: templatePublications.removedAt,
            removalReason: templatePublications.removalReason,
          })
          .from(templatePublications)
          .where(eq(templatePublications.id, publicationId))
        expect(savedTemplate?.name).toBe("Edited working template")
        expect(savedPublication).toMatchObject({
          name: "Reviewed publication name",
          readme: "# Reviewed snapshot",
          reviewStatus: "approved",
          publicationState: "removed",
          removedBy: owner.userId,
          removalReason: "Unpublished by an organization manager.",
        })
        expect(savedPublication?.removedAt).toBeInstanceOf(Date)
      } finally {
        await db
          .delete(templatePublications)
          .where(eq(templatePublications.id, publicationId))
        await db.delete(templates).where(eq(templates.id, foreignTemplateId))
        await db.delete(templates).where(eq(templates.id, templateId))
        const actors = [owner, viewer, otherOwner]
        await db.delete(user).where(
          inArray(
            user.id,
            actors.map((actor) => actor.userId)
          )
        )
        for (const actor of actors) {
          await db
            .delete(organization)
            .where(eq(organization.id, actor.organizationId))
        }
      }
    })
  }
})

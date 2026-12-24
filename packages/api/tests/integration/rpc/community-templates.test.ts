/**
 * @testClass integration
 * @database postgres
 *
 * Verify that the public community list exposes only current approved
 * publications at the database boundary.
 */
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { describe, expect, inject, it, vi } from "vitest"
import { db } from "@workspace/database"
import {
  organization,
  templatePublications,
  templates,
  user,
} from "@workspace/database/schema"
import { apiHost as api } from "../../../src/host.js"
import { logger } from "../../../src/constants/logger.js"

const POSTGRES_READY = inject("postgres:ready") === true

describe("public community template reads", () => {
  if (!POSTGRES_READY) {
    it.skip("requires Postgres", () => {})
  } else {
    it("returns only approved current publications from list and detail", async () => {
      const suffix = randomUUID()
      const organizationId = `community-read-${suffix}`
      const userId = `community-read-${suffix}`
      const orgSlug = `community-${suffix.slice(0, 8)}`
      const rows = [
        { slug: "visible", reviewStatus: "approved", publicationState: "current" },
        { slug: "pending", reviewStatus: "pending", publicationState: "current" },
        { slug: "unpublished", reviewStatus: "approved", publicationState: "unpublished" },
      ] as const
      const templateIds = rows.map(() => randomUUID())
      const publicationIds = rows.map(() => randomUUID())

      await db.insert(user).values({
        id: userId,
        name: userId,
        email: `${userId}@example.com`,
        emailVerified: true,
      })
      await db.insert(organization).values({
        id: organizationId,
        name: organizationId,
        slug: orgSlug,
        createdAt: new Date(),
      })

      try {
        await db.insert(templates).values(
          rows.map((row, index) => ({
            id: templateIds[index],
            slug: `${orgSlug}-${row.slug}`,
            ownerType: "organization" as const,
            organizationId,
            name: row.slug,
            owner: "fixture-owner",
            repo: row.slug,
            category: "saas",
          }))
        )
        await db.insert(templatePublications).values(
          rows.map((row, index) => ({
            id: publicationIds[index],
            templateId: templateIds[index],
            organizationId,
            organizationSlug: orgSlug,
            organizationName: organizationId,
            submittedBy: userId,
            reviewStatus: row.reviewStatus,
            publicationState: row.publicationState,
            sourceCommit: "a".repeat(40),
            slug: row.slug,
            name: row.slug,
            description: "Community template visibility fixture",
            owner: "fixture-owner",
            repo: row.slug,
            category: "saas",
            license: "MIT",
            repositoryName: row.slug,
            canonicalUrl: `https://github.com/fixture-owner/${row.slug}`,
            readme: `# ${row.slug}`,
            distributionRightsConfirmed: true,
          }))
        )

        vi.stubEnv(
          "DEESSE_COMMUNITY_LIST_DIAGNOSTIC_START_AT",
          new Date(Date.now() - 1_000).toISOString()
        )
        const diagnosticLog = vi
          .spyOn(logger, "info")
          .mockImplementation(() => undefined)
        const attemptId = "123e4567-e89b-42d3-a456-426614174000"
        const listResponse = await api.request(
          "/api/v1/rpc/templates/community/list",
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-deesse-community-attempt-id": attemptId,
            },
            body: JSON.stringify({
              data: null,
              path: ["templates", "community", "summary"],
            }),
          }
        )
        expect(listResponse.status).toBe(200)
        expect(diagnosticLog).toHaveBeenCalledWith(
          "community_list_database_read_succeeded",
          { callerContext: "unknown", attemptId }
        )
        const list = await listResponse.json()
        const listSlugs = list.json.templates.map(
          (template: { slug: string }) => template.slug
        )
        expect(listSlugs).toContain(`@${orgSlug}/visible`)
        expect(listSlugs).not.toContain(`@${orgSlug}/pending`)
        expect(listSlugs).not.toContain(`@${orgSlug}/unpublished`)
        expect(list.json.templates[0]).not.toHaveProperty("readme")

        for (const hiddenSlug of ["pending", "unpublished"]) {
          const hiddenResponse = await api.request(
            "/api/v1/rpc/templates/community/detail",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                json: { organizationSlug: orgSlug, templateSlug: hiddenSlug },
                path: ["templates", "community", "detail"],
              }),
            }
          )
          expect(hiddenResponse.status).toBe(200)
          expect((await hiddenResponse.json()).json).toBeNull()
        }

        const detailResponse = await api.request(
          "/api/v1/rpc/templates/community/detail",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              json: { organizationSlug: orgSlug, templateSlug: "visible" },
              path: ["templates", "community", "detail"],
            }),
          }
        )
        expect(detailResponse.status).toBe(200)
        expect((await detailResponse.json()).json.readme).toBe("# visible")
      } finally {
        vi.restoreAllMocks()
        vi.unstubAllEnvs()
        await db
          .delete(templatePublications)
          .where(eq(templatePublications.organizationId, organizationId))
        await db.delete(templates).where(eq(templates.organizationId, organizationId))
        await db.delete(organization).where(eq(organization.id, organizationId))
        await db.delete(user).where(eq(user.id, userId))
      }
    })
  }
})

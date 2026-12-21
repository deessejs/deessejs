/**
 * @testClass integration
 * @database postgres
 */
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterEach, describe, expect, it } from "vitest"
import { serverEnv } from "@workspace/env/server"
import { db } from "../src/client.js"
import { templateRepositorySnapshots, templates } from "../src/schema/index.js"
import { withOrganizationTemplateMutation } from "../src/queries/organization/templates.js"
import { organization } from "../src/schema/auth.js"

describe.skipIf(!serverEnv.TEST_DATABASE_URL)("organization template transaction rollback", () => {
  const organizationId = randomUUID()
  const templateSlug = `rollback-${organizationId}`

  afterEach(async () => {
    const [template] = await db.select({ id: templates.id }).from(templates).where(eq(templates.slug, templateSlug))
    if (template) {
      await db.delete(templateRepositorySnapshots).where(eq(templateRepositorySnapshots.templateId, template.id))
      await db.delete(templates).where(eq(templates.id, template.id))
    }
    await db.delete(organization).where(eq(organization.id, organizationId))
  })

  it("rolls back the template insert when its repository snapshot fails", async () => {
    await db.insert(organization).values({
      id: organizationId,
      name: "Rollback fixture",
      slug: templateSlug,
      createdAt: new Date(),
    })

    await expect(withOrganizationTemplateMutation(async (transaction) => {
      const template = await transaction.insertTemplate({
        organizationId,
        template: {
          slug: templateSlug,
          name: "Rollback fixture",
          descriptionOverride: null,
          owner: "fixture",
          repo: "rollback",
          sourceType: "github",
          category: "tools",
          labels: [],
          licenseFallback: null,
          access: "free",
          imageName: null,
          sortOrder: 0,
        },
      })
      if (!template) throw new Error("Template fixture insert returned no row")
      await transaction.insertSnapshot(template.id, {
        repositoryName: "rollback",
        canonicalUrl: " ",
        repositoryDescription: null,
        license: null,
        topics: [],
        readme: null,
        repositoryUpdatedAt: null,
        stars: 0,
        fetchedAt: new Date(),
        previewImageObjectId: null,
      })
    })).rejects.toBeDefined()

    const remaining = await db.select({ id: templates.id }).from(templates).where(eq(templates.slug, templateSlug))
    expect(remaining).toEqual([])
  })
})

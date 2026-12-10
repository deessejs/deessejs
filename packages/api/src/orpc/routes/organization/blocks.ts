import { ORPCError } from "@orpc/server"
import { z } from "zod"
import type { CoreClient } from "@workspace/core/client"
import {
  createGitHubTemplateSourceAdapter,
} from "@workspace/registry"
import {
  createOrganizationBlock,
  listOrganizationBlockPublications,
} from "@workspace/core/blocks"
import { authGuard } from "../../middleware/auth-middleware.js"
import { base } from "../../base.js"

const orgInput = z.object({ organizationSlug: z.string().min(1) })
const resolve = async (core: CoreClient, userId: string, slug: string) => {
  const org = await core.organization.findForMember({ userId, slug })
  if (!org) throw new ORPCError("FORBIDDEN")
  return org
}
export const list = base
  .input(orgInput)
  .use(authGuard)
  .handler(async ({ input, context }) => {
    const org = await resolve(
      context.core,
      context.user.id,
      input.organizationSlug
    )
    const rows = await listOrganizationBlockPublications(org.id)
    return {
      blocks: rows.map((row) => ({
        ...row,
        descriptor: JSON.parse(row.descriptor),
        submittedAt: row.submittedAt.toISOString(),
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
      })),
    }
  })

export const create = base
  .input(
    z.object({
      ...orgInput.shape,
      slug: z.string().trim().min(1).max(100),
      name: z.string().trim().min(1).max(200),
      description: z.string().max(10000).default(""),
      category: z.string().trim().min(1).max(64),
      repositoryUrl: z.string().url(),
      subdirectory: z.string().default(""),
    })
  )
  .use(authGuard)
  .handler(async ({ input, context }) => {
    const result = await createOrganizationBlock({
      userId: context.user.id,
      organizationSlug: input.organizationSlug,
      slug: input.slug,
      name: input.name,
      description: input.description,
      category: input.category,
      repositoryUrl: input.repositoryUrl,
      subdirectory: input.subdirectory,
      source: createGitHubTemplateSourceAdapter(),
    })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "invalid-repository") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Use a GitHub repository URL.",
      })
    }
    if (result.kind === "invalid-json") {
      throw new ORPCError("BAD_REQUEST", {
        message: "deesse-block.json must contain valid JSON.",
      })
    }
    if (result.kind === "invalid-descriptor") {
      throw new ORPCError("BAD_REQUEST", { message: result.message })
    }
    return result.row
  })

export const submit = base
  .input(
    z.object({
      ...orgInput.shape,
      blockId: z.string().uuid(),
      ref: z.string().min(1).default("HEAD"),
    })
  )
  .use(authGuard)
  .handler(async ({ input, context }) => {
    const result =
      await context.core.blocks.submitOrganizationBlockRevisionFromSource({
        userId: context.user.id,
        organizationSlug: input.organizationSlug,
        blockId: input.blockId,
        ref: input.ref,
        source: createGitHubTemplateSourceAdapter(),
      })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "not-found") throw new ORPCError("NOT_FOUND")
    if (result.kind === "invalid-descriptor") throw new ORPCError("BAD_REQUEST", { message: result.message })
    return result.row
  })

export const organizationBlocksRouter = { list, create, submit }

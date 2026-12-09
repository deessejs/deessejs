import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  createOfficialBlock,
  listOfficialBlockPublications,
} from "@workspace/core/blocks"
import { createGitHubTemplateSourceAdapter } from "@workspace/registry"
import { adminProcedure } from "../../middleware/admin-middleware.js"

export const listOfficial = adminProcedure.handler(async () => {
  const rows = await listOfficialBlockPublications()
  return {
    blocks: rows.map((row) => ({
      ...row,
      descriptor: JSON.parse(row.descriptor),
      submittedAt: row.submittedAt.toISOString(),
      reviewedAt: row.reviewedAt?.toISOString() ?? null,
    })),
  }
})

export const createOfficial = adminProcedure
  .input(
    z.object({
      slug: z.string().trim().min(1).max(100),
      name: z.string().trim().min(1).max(200),
      description: z.string().trim().max(10000).default(""),
      category: z.string().trim().min(1).max(64),
      access: z.enum(["free", "paid"]).default("free"),
      repositoryUrl: z.string().url().max(2048),
      subdirectory: z.string().trim().default(""),
    })
  )
  .handler(async ({ input, context }) => {
    const result = await createOfficialBlock({
      userId: context.user.id,
      slug: input.slug,
      name: input.name,
      description: input.description,
      category: input.category,
      access: input.access,
      repositoryUrl: input.repositoryUrl,
      subdirectory: input.subdirectory,
      source: createGitHubTemplateSourceAdapter(),
    })
    if (result.kind === "invalid-repository") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Use a URL for a public GitHub repository.",
      })
    }
    if (result.kind === "invalid-json") {
      throw new ORPCError("BAD_REQUEST", {
        message: "The repository must contain a valid deesse-block.json.",
      })
    }
    if (result.kind === "invalid-descriptor") {
      throw new ORPCError("BAD_REQUEST", {
        message: result.message,
      })
    }
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "conflict") {
      throw new ORPCError("CONFLICT", {
        message: "An official block with this slug already exists.",
      })
    }
    return result.row
  })

export const adminBlocksRouter = { listOfficial, createOfficial }

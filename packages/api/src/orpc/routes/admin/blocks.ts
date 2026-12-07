import { ORPCError } from "@orpc/server"
import { z } from "zod"
import {
  createOfficialBlockPublication,
  listOfficialBlockPublications,
} from "@workspace/core/blocks"
import {
  createGitHubTemplateSourceAdapter,
  parseBlockDescriptor,
} from "@workspace/registry"
import { parseGitHubRepositoryUrl } from "@workspace/core/templates"
import { adminProcedure } from "../../admin-middleware.js"

const cleanDirectory = (value: string) =>
  value.split("/").filter(Boolean).join("/")
const descriptorPath = (value: string) =>
  [cleanDirectory(value), "deesse-block.json"].filter(Boolean).join("/")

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
    const repository = parseGitHubRepositoryUrl(input.repositoryUrl)
    if (!repository) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Use a URL for a public GitHub repository.",
      })
    }
    const repositoryUrl = `${repository.owner}/${repository.repo}`
    const source = createGitHubTemplateSourceAdapter()
    const revision = await source.resolveRevision(repositoryUrl, "HEAD")
    const snapshot = await source.resolve({
      repository: repositoryUrl,
      ref: revision,
    })
    let descriptorValue: unknown
    try {
      descriptorValue = JSON.parse(
        new TextDecoder().decode(
          await snapshot.readFile(descriptorPath(input.subdirectory))
        )
      )
    } catch {
      throw new ORPCError("BAD_REQUEST", {
        message: "The repository must contain a valid deesse-block.json.",
      })
    }
    const parsed = parseBlockDescriptor(descriptorValue)
    if (!parsed.success) {
      throw new ORPCError("BAD_REQUEST", {
        message: parsed.diagnostics.map((item) => item.message).join(" "),
      })
    }

    const result = await createOfficialBlockPublication({
      userId: context.user.id,
      slug: input.slug,
      name: input.name,
      description: input.description,
      category: input.category,
      access: input.access,
      repositoryUrl,
      subdirectory: cleanDirectory(input.subdirectory),
      sourceCommit: snapshot.revision,
      descriptor: JSON.stringify(parsed.data),
      reviewedAt: new Date(),
    })
    if (result.kind === "forbidden") throw new ORPCError("FORBIDDEN")
    if (result.kind === "conflict") {
      throw new ORPCError("CONFLICT", {
        message: "An official block with this slug already exists.",
      })
    }
    return result.row
  })

export const adminBlocksRouter = { listOfficial, createOfficial }

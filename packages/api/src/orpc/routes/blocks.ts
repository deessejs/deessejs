import { z } from "zod"
import { listPublishedBlocksForCaller, resolvePublishedBlockForCaller } from "@workspace/core/blocks"
import { base } from "../base.js"

export const list = base.handler(async ({ context }) => {
  const rows = await listPublishedBlocksForCaller({
    ...(context.user?.id ? { userId: context.user.id } : {}),
    activeOrganizationId: context.session?.activeOrganizationId ?? null,
  })
  return {
    blocks: rows.map((row) => ({
      ...row,
      descriptor: JSON.parse(row.descriptor),
    })),
  }
})
export const resolve = base
  .input(
    z.object({ organizationSlug: z.string().min(1), slug: z.string().min(1) })
  )
  .handler(async ({ input, context }) => {
    const row = await resolvePublishedBlockForCaller({
      organizationSlug: input.organizationSlug,
      slug: input.slug,
      ...(context.user?.id ? { userId: context.user.id } : {}),
      activeOrganizationId: context.session?.activeOrganizationId ?? null,
    })
    return row
      ? {
          block: {
            ...row,
            descriptor: JSON.parse(row.descriptor),
          },
        }
      : { block: null }
  })
export const blocksRouter = { list, resolve }

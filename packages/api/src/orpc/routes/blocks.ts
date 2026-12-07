import { z } from "zod"
import { listPublishedBlocks, resolvePublishedBlock } from "@workspace/core/blocks"
import { base } from "../base.js"
import { callerHasActiveOrganizationPro } from "../organization-entitlement.js"

export const list = base.handler(async ({ context }) => {
  const hasPro = await callerHasActiveOrganizationPro(context)
  const rows = await listPublishedBlocks(hasPro)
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
    const hasPro = await callerHasActiveOrganizationPro(context)
    const row = await resolvePublishedBlock({
      organizationSlug: input.organizationSlug,
      slug: input.slug,
      hasPro,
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

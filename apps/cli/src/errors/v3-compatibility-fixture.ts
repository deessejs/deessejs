import { error } from "@deessejs/errors"
import { z } from "zod"

const parentFields = z.object({
  requestId: z.string().default("request-default"),
})

const childFields = parentFields.extend({
  itemId: z.string().uuid(),
})

export const CompatibilityParentError = error({
  name: "CompatibilityParentError",
  fields: parentFields,
  message: ({ requestId }) => `Request ${requestId} failed.`,
})

export const CompatibilityChildError = error({
  name: "CompatibilityChildError",
  fields: childFields,
  inherits: CompatibilityParentError,
  message: ({ requestId, itemId }) => `Request ${requestId} could not find ${itemId}.`,
})

export const CompatibilitySiblingError = error({
  name: "CompatibilitySiblingError",
  fields: parentFields.extend({ otherId: z.string().uuid() }),
  inherits: CompatibilityParentError,
  message: ({ requestId, otherId }) => `Request ${requestId} could not find ${otherId}.`,
})

export function createCompatibilityChildError(itemId: string) {
  const instance = CompatibilityChildError({ itemId })

  // These assignments compile only when factory input and output types
  // are inferred separately from the explicitly composed schemas.
  const inferredOutput: { requestId: string; itemId: string } = instance.fields
  return { instance, inferredOutput }
}

import { is } from "@deessejs/errors"
import { ORPCError, os } from "@orpc/server"
import { failureDescriptorSchema } from "@workspace/contracts/v1"
import { DeesseError } from "@workspace/core/errors"
import type { BaseContext } from "./base-context.js"

const categoryToOrpcCode = {
  "not-found": "NOT_FOUND",
  forbidden: "FORBIDDEN",
  "bad-request": "BAD_REQUEST",
  conflict: "CONFLICT",
  precondition: "PRECONDITION_FAILED",
  unavailable: "SERVICE_UNAVAILABLE",
} as const

const errorCompatibility = os.middleware(async ({ next }) => {
  try {
    return await next()
  } catch (cause: unknown) {
    if (!is(cause, DeesseError)) throw cause

    const failure = failureDescriptorSchema.parse(cause.fields.failure)
    const options: {
      message?: string | undefined
      data?: Record<string, unknown> | undefined
    } = {}
    if (failure.safeMessage) options.message = failure.safeMessage
    if (Object.keys(failure.safeData).length) options.data = failure.safeData
    throw new ORPCError(categoryToOrpcCode[failure.category], {
      ...options,
    })
  }
})

// Every procedure shares this one transport projection for Core errors.
export const baseContext = os.$context<BaseContext>()
export const base = baseContext.use(errorCompatibility)

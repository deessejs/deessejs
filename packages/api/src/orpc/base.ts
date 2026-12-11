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
    const data = Object.keys(failure.safeData).length
      ? { data: failure.safeData }
      : {}
    throw new ORPCError(categoryToOrpcCode[failure.category], {
      ...(failure.safeMessage ? { message: failure.safeMessage } : {}),
      ...data,
    })
  }
})

// Every procedure shares this one transport projection for Core errors.
export const base = os.$context<BaseContext>().use(errorCompatibility)

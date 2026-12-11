import { is } from "@deessejs/errors"
import type { ORPCErrorOptions } from "@orpc/client"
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

const errorCompatibility = os.middleware(async ({ next, procedure }) => {
  try {
    return await next()
  } catch (cause: unknown) {
    if (!is(cause, DeesseError)) throw cause

    // The procedure's own declaration is authoritative for a declared code:
    // the same defined flag, status and message its error constructor sets.
    const { declaredCode } = cause.fields
    // Only status and message are read, so the declaration is viewed as a
    // string-keyed record of those two fields.
    const declarations: Readonly<
      Record<string, { status?: number; message?: string } | undefined>
    > = procedure["~orpc"].errorMap
    const declared =
      declaredCode !== undefined && Object.hasOwn(declarations, declaredCode)
        ? declarations[declaredCode]
        : undefined
    if (declaredCode !== undefined && declared) {
      const declaredOptions: ORPCErrorOptions<undefined> = { defined: true }
      if (declared.status !== undefined) declaredOptions.status = declared.status
      if (declared.message !== undefined) declaredOptions.message = declared.message
      throw new ORPCError(declaredCode, declaredOptions)
    }

    const failure = failureDescriptorSchema.parse(cause.fields.failure)
    const options: ORPCErrorOptions<Record<string, unknown> | undefined> = {}
    if (failure.safeMessage) options.message = failure.safeMessage
    if (Object.keys(failure.safeData).length) options.data = failure.safeData
    throw new ORPCError(categoryToOrpcCode[failure.category], options)
  }
})

// Every procedure shares this one transport projection for Core errors.
export const baseContext = os.$context<BaseContext>()
export const base = baseContext.use(errorCompatibility)

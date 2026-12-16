import { is } from "@deessejs/errors"
import type { ORPCErrorOptions } from "@orpc/client"
import { ORPCError, os } from "@orpc/server"
import { failureDescriptorSchema } from "@workspace/contracts/v1"
import { DeesseError, DependencyError } from "@workspace/core/errors"
import type { BaseContext } from "./base-context.js"

const categoryToOrpcCode = {
  "not-found": "NOT_FOUND",
  forbidden: "FORBIDDEN",
  "bad-request": "BAD_REQUEST",
  conflict: "CONFLICT",
  precondition: "PRECONDITION_FAILED",
  unavailable: "SERVICE_UNAVAILABLE",
} as const

// Only status and message are read from a declaration, so it is viewed as a
// string-keyed record of those two fields.
type DeclaredItems = Readonly<
  Record<string, { status?: number; message?: string } | undefined>
>

// The procedure's own declaration is authoritative for a declared code: the
// same defined flag, status and message its error constructor sets. An
// inherited name such as "constructor" is never a declared code.
const declaredErrorFor = (
  declarations: DeclaredItems,
  code: string | undefined
): ORPCError<string, undefined> | undefined => {
  if (code === undefined || !Object.hasOwn(declarations, code)) return undefined
  const declared = declarations[code]
  if (!declared) return undefined
  const options: ORPCErrorOptions<undefined> = { defined: true }
  if (declared.status !== undefined) options.status = declared.status
  if (declared.message !== undefined) options.message = declared.message
  return new ORPCError(code, options)
}

const errorCompatibility = os.middleware(async ({ next, procedure }) => {
  try {
    return await next()
  } catch (cause: unknown) {
    if (!is(cause, DeesseError)) throw cause
    // Dependency failures are typed for internal classification only. Keep
    // them on the existing generic redacted 500 transport path.
    if (is(cause, DependencyError)) throw cause

    const declared = declaredErrorFor(
      procedure["~orpc"].errorMap,
      cause.fields.declaredCode
    )
    if (declared) throw declared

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

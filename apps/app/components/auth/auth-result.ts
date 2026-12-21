/**
 * The shape of an authentication call's outcome as the forms read it. Better
 * Auth's result carries `error` as `null` on success and an object on failure.
 */
export type AuthResult = {
  error?: { message?: string | undefined } | null | undefined
}

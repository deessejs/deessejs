import { success, failure } from "../../output/lifecycle.js"
import { checkBlockSource } from "../../utils/resolve-block-info.js"

export async function executeBlockCheck(
  _: unknown,
  source: string,
  options: { ref?: string }
) {
  const data = await checkBlockSource(
    source,
    options.ref ? { ref: options.ref } : {}
  )
  const result = {
    ok: data.diagnostics.length === 0,
    command: "block check",
    ...data,
  }
  return result.ok ? success(result) : failure(result)
}

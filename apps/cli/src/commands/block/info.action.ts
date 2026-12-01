import { success } from "../../output/lifecycle.js"
import { resolveBlockDescriptorInfo } from "../../utils/resolve-block-info.js"

export async function executeBlockInfo(
  _: unknown,
  source: string,
  options: { ref?: string }
) {
  const data = await resolveBlockDescriptorInfo(
    source,
    options.ref ? { ref: options.ref } : {}
  )
  return success({ ok: true, command: "block info", ...data })
}

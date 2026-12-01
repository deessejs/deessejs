import { success } from "../../output/lifecycle.js"
import { clearResponseCache } from "../../cache/index.js"

export function executeCacheClear() {
  return success(clearResponseCache())
}

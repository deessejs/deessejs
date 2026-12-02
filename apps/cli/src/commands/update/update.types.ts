import type { Outcome } from "../../output/lifecycle.js"
import type { UpdateCheckErrorCode } from "./types.js"
import type { UpdateResult } from "./types.js"

type UpdateCheckFailure = {
  ok: false
  code: UpdateCheckErrorCode
  message: string
}

export type ExecuteUpdate = () => Promise<Outcome<UpdateResult, UpdateResult | UpdateCheckFailure>>

import type { Invocation, Outcome } from "../output/lifecycle.js"
import type {
  AddPlanSummary,
  AddProgress,
  addSuccessPayload,
} from "../utils/add-block.js"
import type { AddOptions } from "../utils/add-types.js"

type AddSuccess =
  | {
      ok: true
      command: "add"
      applied: false
      alreadyInstalled: true
      target: string
    }
  | {
      ok: true
      command: "add"
      applied: false
      dryRun: true
      plan: AddPlanSummary
    }
  | ReturnType<typeof addSuccessPayload>

type AddCancelled = {
  ok: true
  command: "add"
  applied: false
  cancelled: true
}

export type ExecuteAddBlock = (
  ctx: Invocation<AddProgress>,
  source: string,
  options: AddOptions
) => Promise<Outcome<AddSuccess, never, AddCancelled>>

import type { Outcome } from "../../output/lifecycle.js"
import type {
  checkBlockSource,
  resolveBlockDescriptorInfo,
} from "../../utils/resolve-block-info.js"

type CheckResult = Awaited<ReturnType<typeof checkBlockSource>> & {
  ok: boolean
  command: "block check"
}
type InfoResult = Awaited<ReturnType<typeof resolveBlockDescriptorInfo>> & {
  ok: true
  command: "block info"
}

export type ExecuteBlockCheck = (
  _: unknown,
  source: string,
  options: { ref?: string }
) => Promise<Outcome<CheckResult, CheckResult>>

export type ExecuteBlockInfo = (
  _: unknown,
  source: string,
  options: { ref?: string }
) => Promise<Outcome<InfoResult>>

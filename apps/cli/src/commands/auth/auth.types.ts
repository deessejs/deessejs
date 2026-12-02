import type { Outcome } from "../../output/lifecycle.js"
import type { UserIdentity } from "../../lib/auth/flow/device-flow.js"
import type { StoredAuth } from "../../lib/auth/store/store.js"
import type { Invocation } from "../../output/lifecycle.js"

export type DeviceEvent = {
  open: boolean
  verification_uri: string
  user_code: string | null
}

export type ExecuteLoginAction = (
  ctx: Invocation<DeviceEvent>,
  opts: { open?: boolean }
) => Promise<Outcome<{ ok: true; user: UserIdentity }>>

export type ExecuteLogoutAction = () => Promise<
  Outcome<
    | {
        ok: true
        reason: "no_session"
        localTokenCleared: false
        serverSignOutSucceeded: null
        serverStatus: null
      }
    | {
        ok: true
        localTokenCleared: true
        serverSignOutSucceeded: boolean
        serverStatus: number
      }
  >
>

export type ExecuteAuthStatus = () => Promise<
  Outcome<
    | { ok: false; reason: "no_session" }
    | {
        ok: false
        reason: "session_invalid"
        stored: Pick<StoredAuth, "user" | "fetchedAt">
      }
    | {
        ok: true
        user: StoredAuth["user"]
        fetchedAt: string
      }
  >
>

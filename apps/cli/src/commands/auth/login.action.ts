import { success, type Invocation } from "../../output/lifecycle.js"
import {
  fetchUserIdentity,
  openVerificationUrl,
  pollForToken,
  requestDeviceCode,
} from "../../lib/auth/flow/index.js"
import { resolveBaseURL } from "../../lib/auth/store/better-auth-client.js"
import { writeAuth } from "../../lib/auth/store/store.js"

export type DeviceEvent = {
  open: boolean
  verification_uri: string
  user_code: string | null
}

export async function executeLoginAction(
  ctx: Invocation<DeviceEvent>,
  opts: { open?: boolean }
) {
  const issued = await requestDeviceCode()
  const url = new URL(issued.url, resolveBaseURL())
  ctx.progress({
    open: !!opts.open,
    verification_uri: url.toString(),
    user_code: url.searchParams.get("user_code"),
  })
  if (opts.open) await openVerificationUrl(url.toString())
  const token = await pollForToken(issued.deviceCode, issued.expiresBy)
  const user = await fetchUserIdentity(token.accessToken)
  writeAuth({
    access_token: token.accessToken,
    user,
    fetchedAt: new Date().toISOString(),
  })
  return success({ ok: true, user })
}

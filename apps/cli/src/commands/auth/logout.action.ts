import { success, messageOf } from "../../output/lifecycle.js"
import { bearerFetch } from "../../lib/auth/store/bearer-fetch.js"
import { clearAuth, readAuth } from "../../lib/auth/store/store.js"
import { internal } from "../../errors/index.js"

export async function executeLogoutAction() {
  const stored = readAuth()
  if (!stored)
    return success({
      ok: true,
      reason: "no_session",
      localTokenCleared: false,
      serverSignOutSucceeded: null,
      serverStatus: null,
    })
  try {
    const res = await bearerFetch("sign-out", stored.access_token, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    })
    clearAuth()
    return success({
      ok: true,
      localTokenCleared: true,
      serverSignOutSucceeded: res.ok,
      serverStatus: res.status,
    })
  } catch (error) {
    clearAuth()
    throw internal(
      "Server sign-out was not confirmed. The local token was cleared. " +
        messageOf(error)
    )
  }
}

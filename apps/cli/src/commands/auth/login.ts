import { command } from "../../lib/command.js"
import type { UserIdentity } from "../../lib/auth/flow/device-flow.js"
import {
  commandOutput,
  json,
  success,
  text,
  type Invocation,
  type Outcome,
  none,
  diagnostic,
  cliError,
} from "../../output/lifecycle.js"
import pc from "picocolors"
import { formatError } from "../../output/index.js"
import {
  fetchUserIdentity,
  openVerificationUrl,
  pollForToken,
  requestDeviceCode,
} from "../../lib/auth/flow/index.js"
import { resolveBaseURL } from "../../lib/auth/store/better-auth-client.js"
import { writeAuth } from "../../lib/auth/store/store.js"

const output = commandOutput<
  Outcome<{ ok: true; user: UserIdentity }>,
  { open: boolean; verification_uri: string; user_code: string | null }
>({
  start: "Requesting device code...",
  progress: {
    json: ({ open, ...device }) =>
      open
        ? none()
        : json({ event: "device_authorization_pending", ...device }),
    text: (d) =>
      diagnostic(
        pc.cyan(
          d.open
            ? "Open the following URL in your browser if it doesn't open automatically:"
            : "Open this URL in the T3 Code browser:"
        ) +
          "\n" +
          pc.bold(d.verification_uri) +
          (d.user_code ? "\n" + pc.dim("User code: " + d.user_code) : "")
      ),
  },
  success: {
    json,
    text: ({ user }) =>
      text(
        pc.green("✓ logged in as ") +
          pc.bold(user.email ?? user.name ?? user.id)
      ),
  },
  rejection: {
    json: (e) => {
      const err = cliError(e)
      return json({ ok: false, code: err.code, message: err.message })
    },
    text: (e) => diagnostic(formatError(cliError(e))),
  },
})

export const loginCommand = command({
  name: "login",
  output,
  handler: async (
    ctx: Invocation<{
      open: boolean
      verification_uri: string
      user_code: string | null
    }>,
    opts: { open?: boolean }
  ) => {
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
  },
})
  .description("Authorize this machine against the DeesseJS server")
  .option(
    "--no-open",
    "print the verification URL without opening a system browser"
  )

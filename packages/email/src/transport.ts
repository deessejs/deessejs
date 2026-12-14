import { serverEnv } from "@workspace/env/server"
import { ConsoleTransport } from "./transports/console.js"
import { ResendTransport } from "./transports/resend.js"
import type { MailerTransport } from "./types.js"

export type { MailerTransport, SendArgs } from "./types.js"

/**
 * Build a MailerTransport from serverEnv.MAIL_TRANSPORT.
 *
 *   "console" (default) → ConsoleTransport: logs to stdout, no infra
 *   "resend"            → ResendTransport: production
 *
 * The factory is called once, on the first send; the result is reused by the
 * exported singleton. Tests can override via `vi.spyOn(mailer, "send")`.
 */
export function createMailer(): MailerTransport {
  const from = `${serverEnv.RESEND_FROM_NAME} <${serverEnv.RESEND_FROM_EMAIL}>`

  switch (serverEnv.MAIL_TRANSPORT) {
    case "resend":
      if (!serverEnv.RESEND_API_KEY) {
        throw new Error(
          "RESEND_API_KEY is required to use the Resend transport"
        )
      }
      return new ResendTransport({
        apiKey: serverEnv.RESEND_API_KEY,
        from,
      })
    case "console":
    default:
      return new ConsoleTransport({ from })
  }
}

let mailerInstance: MailerTransport | undefined

const getMailer = (): MailerTransport => {
  mailerInstance ??= createMailer()
  return mailerInstance
}

/**
 * Process-wide singleton: import this everywhere instead of createMailer().
 * The transport is created on the first send, so importing this module reads
 * no environment.
 */
export const mailer: Readonly<MailerTransport> = {
  send: (args) => getMailer().send(args),
}

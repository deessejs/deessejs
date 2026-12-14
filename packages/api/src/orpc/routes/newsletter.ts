import { z } from "zod"
import { subscribeToNewsletter } from "@workspace/email"
import { base } from "@/orpc/base.js"
import { checkIpLimit, clientIp } from "@/orpc/middleware/rate-limit.js"

const newsletterSignup = base
  .input(z.object({ email: z.string().trim().email().max(254), consent: z.literal(true) }))
  .handler(async ({ input, context }) => {
    const verdict = await checkIpLimit(
      clientIp(context.headers),
      5,
      60_000,
      "orpc:newsletter-signup",
    )
    if (!verdict.allowed) return { ok: false as const }

    const result = await subscribeToNewsletter({ email: input.email.toLowerCase() })
    return { ok: result !== "unavailable" }
  })

export const newsletterRouter = { signup: newsletterSignup }

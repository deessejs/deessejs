import { ORPCError } from "@orpc/client"
import { toast } from "sonner"

export function markPlaybookDelivered(delivered: { current: boolean }): void {
  delivered.current = true
  toast.success("Check your inbox. The PDF is on the way.")
}

export function handlePlaybookSignupError(
  error: unknown,
  delivered: { current: boolean },
): void {
  if (!(error instanceof ORPCError)) {
    toast.error(
      "Something went wrong. Try again, or email support@deessejs.com.",
    )
    return
  }

  switch (error.code) {
    case "DUPLICATE_SIGNUP":
      if (!delivered.current) markPlaybookDelivered(delivered)
      return
    case "RATE_LIMITED":
      toast.error(
        "You've sent a few signups recently. Please wait a minute and try again.",
      )
      return
    case "EMAIL_SEND_FAILED":
      toast.error(
        "Couldn't send the email right now. Try again in a few minutes or email support@deessejs.com.",
      )
      return
    case "BAD_REQUEST":
    case "INVALID_EMAIL":
      toast.error("That email looks off. Please double-check it.")
      return
    default:
      toast.error(
        "Something went wrong. Try again, or email support@deessejs.com.",
      )
  }
}

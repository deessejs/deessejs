import { toast } from "sonner"

/**
 * Shows the toast for a failed signup. `code` is the declared error code
 * the server returned, or `null` when the request never produced one.
 */
export function handlePlaybookSignupError(code: string | null): void {
  if (code === null) {
    toast.error(
      "Something went wrong. Try again, or email support@deessejs.com."
    )
    return
  }

  switch (code) {
    case "DUPLICATE_SIGNUP":
      toast.error(
        "We recently received a request for this email. Please wait a minute before trying again."
      )
      return
    case "RATE_LIMITED":
      toast.error(
        "You've sent a few signups recently. Please wait a minute and try again."
      )
      return
    case "EMAIL_SEND_FAILED":
      toast.error(
        "We couldn't confirm the email request. Check your inbox before trying again."
      )
      return
    case "BAD_REQUEST":
    case "INVALID_EMAIL":
      toast.error("That email looks off. Please double-check it.")
      return
    default:
      toast.error(
        "Something went wrong. Try again, or email support@deessejs.com."
      )
  }
}

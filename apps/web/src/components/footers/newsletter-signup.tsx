"use client"

import { useState, type FormEvent } from "react"

type NewsletterSignupProps = {
  /** Enables an isolated visual fixture. Never enable this in the live footer. */
  demo?: boolean
  /** Renders a non-interactive visual state in an isolated demo fixture. */
  demoState?: "idle" | "submitting" | "error"
}

export function NewsletterSignup({ demo = false, demoState = "idle" }: NewsletterSignupProps) {
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    demo ? demoState : "idle"
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!demo || !consent || !email) return

    setStatus("submitting")
    window.setTimeout(() => setStatus("success"), 350)
  }

  const message =
    status === "success"
      ? "Demo only: your address was not sent or saved."
      : status === "error"
        ? "We couldn't confirm your subscription. Please try again later."
        : demo
          ? "Demo preview. Submissions are not sent or saved."
          : "Newsletter signup is not available yet."

  return (
    <section aria-labelledby="newsletter-title" className="mt-6 max-w-xl">
      <h2 id="newsletter-title" className="text-sm font-medium text-foreground">
        DeesseJS updates
      </h2>
      <p id="newsletter-description" className="mt-1 text-sm text-muted-foreground">
        Get occasional release notes and feature updates.
      </p>
      <form onSubmit={handleSubmit} className="mt-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="newsletter-email">Email address</label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-describedby="newsletter-description newsletter-status"
            disabled={status === "submitting"}
            placeholder="you@example.com"
            className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!demo || !consent || status === "submitting"}
            className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "submitting" ? "Submitting…" : "Subscribe"}
          </button>
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 size-4 accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
          <span>I agree to receive occasional DeesseJS release and feature updates by email.</span>
        </label>
        <p id="newsletter-status" role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-muted-foreground">
          {message}
        </p>
      </form>
    </section>
  )
}

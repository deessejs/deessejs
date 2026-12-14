"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

type NewsletterSignupProps = {
  /** Enables an isolated visual fixture. Never enable this in the live footer. */
  demo?: boolean
  /** Renders a non-interactive visual state in an isolated demo fixture. */
  demoState?: "idle" | "submitting" | "error"
  /** Subscribes the address. The product wrapper supplies the API call. */
  onSubscribe: (input: { email: string; consent: true }) => Promise<{ ok: boolean }>
}

export function NewsletterSignup({ demo = false, demoState = "idle", onSubscribe }: NewsletterSignupProps) {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    demo ? demoState : "idle"
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email) return

    setStatus("submitting")
    if (demo) {
      window.setTimeout(() => setStatus("success"), 350)
      return
    }
    void onSubscribe({ email, consent: true }).then(({ ok }) => {
      setStatus(ok ? "success" : "error")
    }).catch(() => setStatus("error"))
  }

  const messageForStatus = () => {
    if (status === "success") {
      return demo
        ? "Demo only: your address was not sent or saved."
        : "You're subscribed to DeesseJS updates."
    }
    if (status === "error") return "We couldn't confirm your subscription. Please try again later."
    return demo
      ? "Demo preview. Submissions are not sent or saved."
      : "Your email is used only for DeesseJS release and feature updates. You can unsubscribe anytime."
  }

  return (
    <section aria-labelledby="newsletter-title" className="flex w-full flex-col lg:ml-auto lg:w-[340px] lg:flex-1 lg:justify-end">
      <h2 id="newsletter-title" className="text-sm font-medium text-foreground">
        DeesseJS updates
      </h2>
      <p id="newsletter-description" className="mt-1 text-sm text-muted-foreground lg:mb-3">
        Get occasional release notes and feature updates.
      </p>
      <form onSubmit={handleSubmit} className="mt-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="newsletter-email">Email address</label>
          <Input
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
            className="h-10 lg:h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
          />
          <Button
            type="submit"
            disabled={status === "submitting"}
            className="h-10 lg:h-8 rounded-md bg-primary px-4 lg:px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "submitting" ? "Submitting…" : "Subscribe"}
          </Button>
        </div>
        <p id="newsletter-status" role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-muted-foreground">
          {messageForStatus()}
        </p>
      </form>
    </section>
  )
}

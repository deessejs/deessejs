"use client"

import { orpc } from "@/lib/orpc"
import { NewsletterSignup } from "@/components/footers/newsletter-signup"

export function ProductNewsletterSignup() {
  return (
    <NewsletterSignup onSubscribe={(input) => orpc.newsletter.signup(input)} />
  )
}

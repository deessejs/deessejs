"use client"

import { ORPCError } from "@orpc/client"
import { orpc } from "@/lib/orpc"
import { Form, type PlaybookSignupResult } from "@/components/pages/playbook/form"

export function PlaybookSignupFormContainer() {
  async function signup(input: {
    email: string
    consentMarketing: boolean
  }): Promise<PlaybookSignupResult> {
    try {
      const { ok } = await orpc.playbook.signup(input)
      return { ok: true, accepted: ok }
    } catch (error) {
      return { ok: false, code: error instanceof ORPCError ? error.code : null }
    }
  }

  return <Form onSignup={signup} />
}

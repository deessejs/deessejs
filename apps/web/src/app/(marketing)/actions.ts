"use server"

import { ORPCError } from "@orpc/client"
import { orpc } from "@/lib/orpc"

export async function submitProjectInquiry(
  input: Parameters<typeof orpc.projectInquiries.submit>[0]
): Promise<void> {
  await orpc.projectInquiries.submit(input)
}

export async function signupPlaybook(input: {
  email: string
  consentMarketing: boolean
}): Promise<
  { ok: true; accepted: boolean } | { ok: false; code: string | null }
> {
  try {
    const { ok } = await orpc.playbook.signup(input)
    return { ok: true, accepted: ok }
  } catch (error) {
    return { ok: false, code: error instanceof ORPCError ? error.code : null }
  }
}

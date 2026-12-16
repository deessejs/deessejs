"use server"

import { orpc } from "@/lib/orpc"

export async function subscribeToProductNewsletter(input: {
  email: string
  consent: true
}): Promise<{ ok: boolean }> {
  return orpc.newsletter.signup(input)
}

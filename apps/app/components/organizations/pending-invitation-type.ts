import type { client } from "@/lib/client"

export type PendingInvitation = Awaited<
  ReturnType<typeof client.rpc.organization.pendingInvitations>
>[number]

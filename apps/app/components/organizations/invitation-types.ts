import type { client } from "@/lib/client"

export type InvitationDetails = NonNullable<
  Awaited<ReturnType<typeof client.auth.organization.getInvitation>>["data"]
>

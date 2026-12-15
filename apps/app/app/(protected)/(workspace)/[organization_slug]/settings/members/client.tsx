"use client"

import { queryOptions, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import type { PendingInvitation } from "@/components/organizations/pending-invitation-type"
import { MemberManagement } from "@/components/organizations/settings/members/member-management.tsx"

function memberManagementQueryOptions(
  organizationId: string,
  slug: string,
  canManage: boolean
) {
  return queryOptions({
    queryKey: ["organization-members", organizationId, slug, canManage],
    queryFn: async () => {
      const [memberResult, invitationResult] = await Promise.all([
        client.auth.organization.listMembers({
          query: { organizationId, limit: 100, offset: 0 },
        }),
        canManage
          ? client.rpc.organization.pendingInvitations({ slug })
          : Promise.resolve([]),
      ])
      if (memberResult.error) {
        throw new Error(memberResult.error.message ?? "Could not load members.")
      }
      return {
        members: memberResult.data?.members ?? [],
        invitations: invitationResult,
      }
    },
  })
}

export function MemberManagementClient() {
  const { id: organizationId, slug, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const query = useQuery(
    memberManagementQueryOptions(organizationId, slug, canManage)
  )

  async function inviteMember(email: string) {
    const { error } = await client.auth.organization.inviteMember({
      email,
      role: "member",
      organizationId,
    })
    if (error) {
      throw new Error(error.message ?? "The invitation could not be sent.")
    }
    toast.success("Invitation sent")
    await query.refetch()
  }

  async function cancelInvitation(invitationId: string) {
    const { error } = await client.auth.organization.cancelInvitation({
      invitationId,
    })
    if (error) {
      throw new Error(error.message ?? "The invitation could not be canceled.")
    }
    toast.success("Invitation canceled")
    await query.refetch()
  }

  async function resendInvitation(invitation: PendingInvitation) {
    const { error } = await client.auth.organization.inviteMember({
      email: invitation.email,
      role: "member",
      organizationId,
      resend: true,
    })
    if (error) {
      throw new Error(error.message ?? "The invitation could not be resent.")
    }
    toast.success("Invitation resent")
    await query.refetch()
  }

  return (
    <MemberManagement
      canManage={canManage}
      members={query.data?.members ?? []}
      invitations={query.data?.invitations ?? []}
      loading={query.isPending}
      queryFailure={query.error?.message ?? null}
      onInvite={inviteMember}
      onCancel={cancelInvitation}
      onResend={resendInvitation}
    />
  )
}

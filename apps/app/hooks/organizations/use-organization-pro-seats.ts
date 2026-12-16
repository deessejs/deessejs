import { queryOptions, useQuery } from "@tanstack/react-query"
import { client } from "@/lib/client"
import type { BillingOrganization } from "@/components/settings/organization-billing-types"

export function useOrganizationProSeats(
  organization: BillingOrganization,
  enabled: boolean
) {
  return useQuery(
    queryOptions({
      queryKey: ["organization-pro-seats", organization.id, organization.slug],
      enabled,
      queryFn: async () => {
        const [memberResult, assignments] = await Promise.all([
          client.auth.organization.listMembers({
            query: { organizationId: organization.id, limit: 100, offset: 0 },
          }),
          client.rpc.organization.proSeatAssignments({
            slug: organization.slug,
          }),
        ])
        if (memberResult.error) {
          throw new Error(
            memberResult.error.message ?? "Could not load members."
          )
        }
        return {
          members: memberResult.data?.members ?? [],
          assigned: new Set(assignments.memberIds),
        }
      },
    })
  )
}

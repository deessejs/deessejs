import { client } from "@/lib/client"
import { queryOptions, useQuery } from "@tanstack/react-query"

const myOrganizationsWithPlansQueryOptions = () =>
  queryOptions({
    queryKey: ["organizations", "mine", "plans"] as const,
    queryFn: () => client.rpc.organization.listMineWithPlans(),
    retry: false,
    refetchOnMount: "always",
  })

export function useMyOrganizationsWithPlans() {
  return useQuery(myOrganizationsWithPlansQueryOptions())
}

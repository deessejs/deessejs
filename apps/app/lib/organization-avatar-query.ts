import { queryOptions } from "@tanstack/react-query"
import { client } from "@/lib/client"

export const organizationAvatarQueryKey = (slug: string) =>
  ["organization", "avatar", slug] as const

export const organizationAvatarQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: organizationAvatarQueryKey(slug),
    queryFn: () => client.rpc.organization.avatar.get({ slug }),
    retry: false,
  })

"use client"

import { queryOptions, useQuery } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { NavUser } from "@/components/sidebars/nav-user"
import { OrganizationSwitcher } from "@/components/sidebars/organization-switcher"
import { client } from "@/lib/client"
import { useOrganizationSwitcherState } from "@/hooks/organizations/use-organization-switcher-state"

const profileAvatarQueryOptions = () =>
  queryOptions({
    queryKey: ["profile", "avatar"],
    queryFn: () => client.rpc.profile.avatar.get(),
    retry: false,
  })

export function AccountNavUserClient({
  presentation = "sidebar",
}: {
  presentation?: "header" | "sidebar"
}) {
  const router = useRouter()
  const { data: session } = client.auth.useSession()
  const avatar = useQuery({
    ...profileAvatarQueryOptions(),
    enabled: Boolean(session?.user),
  })

  async function signOut() {
    await client.auth.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login")
        },
      },
    })
  }

  return (
    <NavUser
      presentation={presentation}
      user={session?.user}
      profileAvatarUrl={avatar.data?.imageUrl}
      onSignOut={signOut}
    />
  )
}

export function OrganizationSwitcherClient({
  activeOrganization = false,
  preserveSettingsPath = false,
}: {
  activeOrganization?: boolean
  preserveSettingsPath?: boolean
}) {
  const props = useOrganizationSwitcherState({
    activeOrganization,
    preserveSettingsPath,
  })
  return <OrganizationSwitcher {...props} />
}

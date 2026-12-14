"use client"

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { NavUser } from "@/components/sidebars/nav-user"
import { client } from "@/lib/client"

const profileAvatarQueryOptions = () =>
  queryOptions({
    queryKey: ["profile", "avatar"],
    queryFn: () => client.rpc.profile.avatar.get(),
    retry: false,
  })

/**
 * The account menu, wired to the session, the profile avatar and the
 * sign-out call. The menu itself renders in `components/sidebars/nav-user`.
 */
export function AccountNavUser({
  presentation = "sidebar",
}: {
  presentation?: "header" | "sidebar"
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  // Top-level hook call: component top-level is a valid hook context per
  // React's rules. The audit §3.5 bug was calling useSession() inside an
  // async callback (useCallback body), which IS a violation. Here at
  // top-level, useSession() is correct.
  const { data: session } = client.auth.useSession()
  const avatar = useQuery({
    ...profileAvatarQueryOptions(),
    enabled: Boolean(session?.user),
  })

  async function signOut() {
    await client.auth.signOut({
      fetchOptions: {
        onSuccess: () => {
          queryClient.clear()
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

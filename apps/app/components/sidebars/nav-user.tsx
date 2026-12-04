"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import {
  ChevronsUpDownIcon,
} from "lucide-react"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { getInitials } from "@/lib/initials"
import { WEB_URL } from "@/lib/app-config"
import { AccountDropdownMenu } from "./account-dropdown-menu.js"
import { LogoutConfirmationDialog } from "./logout-confirmation-dialog.js"

const VERCEL_AVATAR_BASE = "https://vercel.com/api/www/avatar"
const profileAvatarQueryOptions = () =>
  queryOptions({
    queryKey: ["profile", "avatar"],
    queryFn: () => client.rpc.profile.avatar.get(),
    retry: false,
  })

function getAvatarUrl(email: string, image?: string | null): string {
  if (image) return image
  return `${VERCEL_AVATAR_BASE}?s=40&u=${encodeURIComponent(email)}&dpl=dpl_AS99V7XmtTzE4xdb72tYFtNTVV48`
}

/**
 * The account menu.
 *
 * The sidebar trigger names the account; the header trigger shows only
 * the avatar. The menu repeats the identity at its head and carries
 * the account settings and sign-out action.
 *
 * The menu is mounted in the rail's footer and in the header of the
 * surfaces that have no rail. The account identity is available in
 * the menu in either presentation.
 *
 * The sign-out flow is the component's own: the dialog, the
 * `client.auth.signOut` call and the redirect to the login page.
 */
export function NavUser({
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
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  const user = session?.user

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutDialogOpen(false)
    await client.auth.signOut({
      fetchOptions: {
        onSuccess: () => {
          queryClient.clear()
          router.push("/login")
        },
      },
    })
  }

  // No session — render an anonymous "Guest" placeholder
  if (!user) {
    return (
      <Avatar className="h-8 w-8 rounded-lg">
        <AvatarFallback className="rounded-lg">?</AvatarFallback>
      </Avatar>
    )
  }

  const avatarUrl =
    avatar.data?.imageUrl ?? getAvatarUrl(user.email, user.image)
  const initials = getInitials(user.name)

  return (
    <>
      <SidebarMenu className={presentation === "header" ? "w-auto" : undefined}>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size={presentation === "header" ? "default" : "lg"}
                tooltip={user.name}
                aria-label={
                  presentation === "header"
                    ? `Open account menu for ${user.name}`
                    : undefined
                }
                className={
                  presentation === "header"
                    ? "w-10 justify-center p-1 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                    : "data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                }
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    src={avatarUrl}
                    alt={presentation === "header" ? "" : user.name}
                  />
                  <AvatarFallback className="rounded-lg">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                {presentation === "sidebar" && (
                  <>
                    <div className="hidden min-w-0 flex-1 flex-col text-left text-sm leading-tight sm:flex">
                      <span className="truncate font-medium">{user.name}</span>
                      <span className="truncate text-xs">{user.email}</span>
                    </div>
                    <ChevronsUpDownIcon className="ml-auto size-4" />
                  </>
                )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <AccountDropdownMenu
              presentation={presentation}
              userName={user.name}
              email={user.email}
              avatarUrl={avatarUrl}
              initials={initials}
              isLoggingOut={loggingOut}
              onLogoutClick={() => setLogoutDialogOpen(true)}
            />
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <LogoutConfirmationDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        isLoggingOut={loggingOut}
        onLogout={() => void handleLogout()}
      />
    </>
  )
}

"use client"

import { useState } from "react"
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
import { ChevronsUpDownIcon } from "lucide-react"
import { getInitials } from "@/lib/initials"
import { AccountDropdownMenu } from "@/components/sidebars/account-dropdown-menu"
import { LogoutConfirmationDialog } from "@/components/sidebars/logout-confirmation-dialog"

const VERCEL_AVATAR_BASE = "https://vercel.com/api/www/avatar"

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
 * The session, the avatar and the sign-out call come from
 * `app/(protected)/account-nav-user`. This component owns the
 * dialog and the pending state only.
 */
export function NavUser({
  presentation = "sidebar",
  user,
  profileAvatarUrl,
  onSignOut,
}: {
  presentation?: "header" | "sidebar"
  user:
    | { name: string; email: string; image?: string | null | undefined }
    | null
    | undefined
  profileAvatarUrl?: string | null | undefined
  onSignOut: () => Promise<void>
}) {
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutDialogOpen(false)
    await onSignOut()
  }

  // No session — render an anonymous "Guest" placeholder
  if (!user) {
    return (
      <Avatar className="h-8 w-8 rounded-lg">
        <AvatarFallback className="rounded-lg">?</AvatarFallback>
      </Avatar>
    )
  }

  const avatarUrl = profileAvatarUrl ?? getAvatarUrl(user.email, user.image)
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

"use client"

import Link from "next/link"
import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import {
  BadgeCheckIcon,
  BookOpenIcon,
  ChevronsUpDownIcon,
  CircleHelpIcon,
  HistoryIcon,
  HouseIcon,
  LogOutIcon,
} from "lucide-react"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { getInitials } from "@/lib/initials"
import { SETTINGS_PATHS } from "@/lib/settings-paths"
import { APP_URL, DOCS_URL, WEB_URL } from "@/lib/app-config"

const VERCEL_AVATAR_BASE = "https://vercel.com/api/www/avatar"
const HELP_URL = new URL("/help", WEB_URL).toString()
const CHANGELOG_URL = new URL("/changelog", WEB_URL).toString()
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
            <DropdownMenuContent
              className="min-w-56 rounded-lg"
              side={presentation === "sidebar" ? "top" : "bottom"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={avatarUrl} alt={user.name} />
                    <AvatarFallback className="rounded-lg">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link href={SETTINGS_PATHS.profile}>
                    <BadgeCheckIcon />
                    Account settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={DOCS_URL} target="_blank" rel="noreferrer">
                    <BookOpenIcon />
                    Docs
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={HELP_URL} target="_blank" rel="noreferrer">
                    <CircleHelpIcon />
                    Help
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={CHANGELOG_URL} target="_blank" rel="noreferrer">
                    <HistoryIcon />
                    Changelog
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={APP_URL} target="_blank" rel="noreferrer">
                    <HouseIcon />
                    Homepage
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setLogoutDialogOpen(true)}
                disabled={loggingOut}
              >
                <LogOutIcon />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log out?</DialogTitle>
            <DialogDescription>
              You will be signed out of your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setLogoutDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? "Signing out…" : "Log out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

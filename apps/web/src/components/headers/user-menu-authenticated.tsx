"use client"

import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"
import { LayoutDashboardIcon, LogOutIcon } from "lucide-react"

export function UserMenuAuthenticated({
  variant, name, email, avatarUrl, initials, dashboardHref, logoutDialogOpen, setLogoutDialogOpen, loggingOut, handleLogout,
}: {
  variant: "desktop" | "mobile"
  name: string | null
  email: string
  avatarUrl: string
  initials: string
  dashboardHref: string
  logoutDialogOpen: boolean
  setLogoutDialogOpen: (open: boolean) => void
  loggingOut: boolean
  handleLogout: () => void
}) {
  if (variant === "desktop") {
    return (
      <div
        data-testid="header-user-menu"
        data-authenticated="true"
        className="flex items-center gap-1.5"
      >
        <Button asChild variant="outline" data-testid="header-dashboard-button">
          <Link href={dashboardHref}>Dashboard</Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex size-8 items-center justify-center rounded-full ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Open user menu"
            data-testid="header-avatar-trigger"
          >
            <Avatar className="size-8">
              <AvatarImage src={avatarUrl} alt={name ?? email} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={6} className="w-56">
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex flex-col gap-0.5 px-2 py-1.5">
                <span className="truncate text-sm font-medium">
                  {name ?? email}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {email}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={dashboardHref}>
                <LayoutDashboardIcon />
                Dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault()
                setLogoutDialogOpen(true)
              }}
              data-testid="header-sign-out"
            >
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Sign out?</DialogTitle>
              <DialogDescription>
                You will be signed out of your account.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setLogoutDialogOpen(false)}
                disabled={loggingOut}
              >
                Cancel
              </Button>
              <Button onClick={handleLogout} disabled={loggingOut}>
                {loggingOut ? "Signing out…" : "Sign out"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // Mobile Sheet footer: keep the visual structure simple. The
  // mobile dropdown lives inside the sheet's scrollable area, so
  // we use the same avatar + DropdownMenu but with full-width
  // menu items for tap targets.
  return (
    <div
      data-testid="header-user-menu"
      data-authenticated="true"
      className="mt-auto flex flex-col gap-3"
    >
      <div className="flex items-center gap-3">
        <Avatar className="size-9">
          <AvatarImage src={avatarUrl} alt={name ?? email} />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">
            {name ?? email}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {email}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Button asChild variant="outline" className="w-full justify-start">
          <Link href={dashboardHref}>
            <LayoutDashboardIcon />
            Dashboard
          </Link>
        </Button>
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => setLogoutDialogOpen(true)}
          disabled={loggingOut}
        >
          <LogOutIcon />
          Sign out
        </Button>
      </div>

      <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <DialogDescription>
              You will be signed out of your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setLogoutDialogOpen(false)}
              disabled={loggingOut}
            >
              Cancel
            </Button>
            <Button onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? "Signing out…" : "Sign out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

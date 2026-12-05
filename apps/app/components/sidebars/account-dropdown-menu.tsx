"use client"

import Link from "next/link"
import { BadgeCheckIcon, BookOpenIcon, CircleHelpIcon, HistoryIcon, HouseIcon, LogOutIcon } from "lucide-react"
import { DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@workspace/ui/components/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { SETTINGS_PATHS } from "@/lib/settings-paths"
import { APP_URL, DOCS_URL, WEB_URL } from "@/lib/app-config"

const HELP_URL = new URL("/help", WEB_URL).toString()
const CHANGELOG_URL = new URL("/changelog", WEB_URL).toString()

export function AccountDropdownMenu({
  presentation, userName, email, avatarUrl, initials, isLoggingOut, onLogoutClick,
}: {
  presentation: "header" | "sidebar"
  userName: string
  email: string
  avatarUrl: string
  initials: string
  isLoggingOut: boolean
  onLogoutClick: () => void
}) {
  return (
    <DropdownMenuContent
              className="min-w-56 rounded-lg"
              side={presentation === "sidebar" ? "top" : "bottom"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={avatarUrl} alt={userName} />
                    <AvatarFallback className="rounded-lg">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{userName}</span>
                    <span className="truncate text-xs">{email}</span>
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
                onClick={onLogoutClick}
                disabled={isLoggingOut}
              >
                <LogOutIcon />
                Log out
              </DropdownMenuItem>
    </DropdownMenuContent>
  )
}

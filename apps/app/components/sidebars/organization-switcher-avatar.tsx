"use client"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { getInitials } from "@/lib/initials"

export function OrganizationSwitcherIdentity({
  avatarUrl,
  logo,
  label,
  slugLabel,
}: {
  avatarUrl: string | null | undefined
  logo: string | null | undefined
  label: string
  slugLabel: string
}) {
  return (
    <>
      <OrganizationAvatar avatarUrl={avatarUrl ?? logo} label={label} />
      <span className="flex min-w-0 flex-1 flex-col text-left leading-tight">
        <span className="truncate font-medium">{label}</span>
        <span className="truncate text-xs text-sidebar-foreground/70">
          {slugLabel}
        </span>
      </span>
    </>
  )
}

function OrganizationAvatar({
  avatarUrl,
  label,
}: {
  avatarUrl: string | null | undefined
  label: string
}) {
  return (
    <Avatar className="size-8 shrink-0 rounded-md">
      {avatarUrl ? (
        <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback className="rounded-md bg-primary/10 text-xs font-semibold text-primary">
        {getInitials(label)}
      </AvatarFallback>
    </Avatar>
  )
}

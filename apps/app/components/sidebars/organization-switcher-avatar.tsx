"use client"

import { useQuery } from "@tanstack/react-query"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { getInitials } from "@/lib/initials"
import { organizationAvatarQueryOptions } from "@/lib/organization-avatar-query"

export function OrganizationSwitcherIdentity({ slug, logo, label, slugLabel }: {
  slug: string | undefined
  logo: string | null | undefined
  label: string
  slugLabel: string
}) {
  return (
    <>
      <OrganizationAvatar slug={slug} logo={logo} label={label} />
      <span className="flex min-w-0 flex-1 flex-col text-left leading-tight">
        <span className="truncate font-medium">{label}</span>
        <span className="truncate text-xs text-sidebar-foreground/70">{slugLabel}</span>
      </span>
    </>
  )
}

function OrganizationAvatar({
  slug,
  logo,
  label,
}: {
  slug: string | undefined
  logo: string | null | undefined
  label: string
}) {
  const avatar = useQuery({
    ...organizationAvatarQueryOptions(slug ?? ""),
    enabled: slug !== undefined,
  })
  const avatarUrl = avatar.data?.imageUrl ?? logo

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

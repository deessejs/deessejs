"use client"

import { useQuery } from "@tanstack/react-query"
import { usePathname } from "next/navigation"
import { client } from "@/lib/client"
import { organizationAvatarQueryOptions } from "@/lib/organization-avatar-query"
import {
  createOrganization,
  selectOrganization,
} from "@/lib/organization-calls"
import { organizationSlugFromPathname } from "@/lib/workspace-paths"

export function useOrganizationSwitcherState({
  activeOrganization,
  preserveSettingsPath,
}: {
  activeOrganization: boolean
  preserveSettingsPath: boolean
}) {
  const pathname = usePathname()
  const { data: session } = client.auth.useSession()
  const organizations = client.auth.useListOrganizations()
  const slug = activeOrganization
    ? null
    : organizationSlugFromPathname(pathname)
  const list = organizations.data ?? []
  const activeOrganizationId = session?.session?.activeOrganizationId
  const current = activeOrganization
    ? list.find((organization) => organization.id === activeOrganizationId)
    : list.find((organization) => organization.slug === slug)
  const avatar = useQuery({
    ...organizationAvatarQueryOptions(current?.slug ?? ""),
    enabled: current !== undefined,
  })

  return {
    activeOrganization,
    preserveSettingsPath,
    organizations: list,
    current,
    slug,
    avatarUrl: avatar.data?.imageUrl,
    isPending: organizations.isPending,
    hasError: Boolean(organizations.error),
    activeOrganizationId,
    onSwitch: (organization: { id: string }) =>
      selectOrganization(organization.id),
    onCreate: createOrganization,
    onCreated: () => void organizations.refetch(),
  }
}

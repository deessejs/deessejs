"use client"

import { useQuery } from "@tanstack/react-query"
import { ORPCError } from "@orpc/client"
import { usePathname } from "next/navigation"
import type { CreateOrganizationResult } from "@/components/organizations/create-organization-dialog"
import {
  OrganizationSwitcher,
  type SwitchOrganizationResult,
} from "@/components/sidebars/organization-switcher"
import { client } from "@/lib/client"
import { organizationAvatarQueryOptions } from "@/lib/organization-avatar-query"
import { organizationSlugFromPathname } from "@/lib/workspace-paths"

/**
 * The organization switcher, wired to the session, the organization list,
 * the selection call and the creation call. The rail's presentation and
 * navigation live in `components/sidebars/organization-switcher`.
 */
export function OrganizationSwitcherContainer({
  activeOrganization = false,
  preserveSettingsPath = false,
}: {
  activeOrganization?: boolean
  preserveSettingsPath?: boolean
}) {
  const pathname = usePathname()
  const { data: session } = client.auth.useSession()
  const organizations = client.auth.useListOrganizations()
  const slug = activeOrganization ? null : organizationSlugFromPathname(pathname)
  const list = organizations.data ?? []
  const activeOrganizationId = session?.session?.activeOrganizationId
  const current = activeOrganization
    ? list.find((organization) => organization.id === activeOrganizationId)
    : list.find((organization) => organization.slug === slug)
  const avatar = useQuery({
    ...organizationAvatarQueryOptions(current?.slug ?? ""),
    enabled: current !== undefined,
  })

  async function switchTo(organization: {
    id: string
    slug: string
  }): Promise<SwitchOrganizationResult> {
    try {
      const { error: refusal } = await client.auth.organization.setActive({
        organizationId: organization.id,
      })
      if (refusal) return { ok: false, message: refusal.message }
    } catch {
      // The call never came back: the network is down, or the server
      // answered nothing. The browser cannot tell that apart from a
      // refusal, and neither can the caller.
      return { ok: false }
    }
    return { ok: true }
  }

  async function createOrganization(
    name: string
  ): Promise<CreateOrganizationResult> {
    try {
      const organization = await client.rpc.organization.create({ name })
      return { ok: true, organization }
    } catch (failure) {
      return {
        ok: false,
        code: failure instanceof ORPCError ? failure.code : null,
      }
    }
  }

  return (
    <OrganizationSwitcher
      activeOrganization={activeOrganization}
      preserveSettingsPath={preserveSettingsPath}
      organizations={list}
      current={current}
      slug={slug}
      avatarUrl={avatar.data?.imageUrl}
      isPending={organizations.isPending}
      hasError={Boolean(organizations.error)}
      activeOrganizationId={activeOrganizationId}
      onSwitch={switchTo}
      onCreate={createOrganization}
      onCreated={() => {
        // The creation goes through the API and not through the
        // plugin's own endpoint, so the plugin's listener never
        // fires and the list has to be refreshed by hand.
        void organizations.refetch()
      }}
    />
  )
}

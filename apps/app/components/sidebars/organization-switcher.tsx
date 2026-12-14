"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { DropdownMenu, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import {
  ChevronsUpDownIcon,
} from "lucide-react"

import {
  organizationSlugFromPathname,
  workspaceHomePath,
  workspaceSettingsPath,
} from "@/lib/workspace-paths"
import { CreateOrganizationDialog } from "@/components/organizations/create-organization-dialog"
import { OrganizationSwitcherIdentity } from "@/components/sidebars/organization-switcher-avatar"
import { OrganizationSwitcherMenu } from "@/components/sidebars/organization-switcher-menu"

/**
 * The words the rail shows when a switch did not happen.
 *
 * A refusal from the server and a network that never answers are the
 * same thing from the browser: the organization could not be selected.
 * The two differ in the log, not in the rail, and a rail that blamed
 * the caller for the server's absence would be lying.
 */
const SWITCH_FAILED_MESSAGE = "The organization could not be selected."

/**
 * The organization the page belongs to, and the way to another one.
 * Account settings have no organization slug in the URL, so that shell
 * can opt into naming the session's active organization instead.
 *
 * The switcher names the organization of the page, not the session's
 * active organization: the rail says what the caller is looking at.
 * The two can disagree, and the disagreement lasts until the caller
 * switches explicitly through the rail. Nothing in a page view writes
 * the session's selection, so the selection stays the caller's choice.
 *
 * The list comes from the plugin's own endpoint, which answers the
 * caller's own memberships and carries no authorization decision.
 *
 * The write comes before the navigation, because the write is what
 * `/home` reads. A refused write leaves the caller where they are and
 * says so in the rail.
 */
export function OrganizationSwitcher({
  activeOrganization = false,
  preserveSettingsPath = false,
}: {
  activeOrganization?: boolean
  preserveSettingsPath?: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { setOpenMobile } = useSidebar()
  const { data: session } = client.auth.useSession()
  const slug = activeOrganization
    ? null
    : organizationSlugFromPathname(pathname)
  const organizations = client.auth.useListOrganizations()
  const [failure, setFailure] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const list = organizations.data ?? []
  const activeOrganizationId = session?.session?.activeOrganizationId
  const current = activeOrganization
    ? list.find((organization) => organization.id === activeOrganizationId)
    : list.find((organization) => organization.slug === slug)
  const currentLabel =
    current?.name ??
    (activeOrganization ? "Select an organization" : (slug ?? "Organization"))
  const currentSlug = current?.slug ?? slug

  async function switchTo(organization: { id: string; slug: string }) {
    setFailure(null)
    try {
      const { error: refusal } = await client.auth.organization.setActive({
        organizationId: organization.id,
      })
      if (refusal) {
        setFailure(refusal.message ?? SWITCH_FAILED_MESSAGE)
        return
      }
    } catch {
      // The call never came back: the network is down, or the server
      // answered nothing. The browser cannot tell that apart from a
      // refusal, and neither can the caller.
      setFailure(SWITCH_FAILED_MESSAGE)
      return
    }
    setOpenMobile(false)
    const settingsPath =
      preserveSettingsPath && slug ? workspaceSettingsPath(slug) : null
    const settingsSuffix =
      settingsPath &&
      (pathname === settingsPath || pathname.startsWith(`${settingsPath}/`))
        ? pathname.slice(settingsPath.length)
        : null
    router.push(
      settingsSuffix === null
        ? workspaceHomePath(organization.slug)
        : `${workspaceSettingsPath(organization.slug)}${settingsSuffix}`
    )
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size="lg" tooltip={currentLabel}>
                <OrganizationSwitcherIdentity
                  slug={current?.slug}
                  logo={current?.logo}
                  label={currentLabel}
                  slugLabel={currentSlug ? `/${currentSlug}` : "Choose a workspace"}
                />
                <ChevronsUpDownIcon
                  className="ml-auto size-4 shrink-0 opacity-60"
                  aria-hidden
                />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <OrganizationSwitcherMenu
              organizations={list}
              isPending={organizations.isPending}
              hasError={Boolean(organizations.error)}
              activeOrganization={activeOrganization}
              activeOrganizationId={activeOrganizationId}
              slug={slug}
              onSwitch={switchTo}
              onCreate={() => {
                setOpenMobile(false)
                setDialogOpen(true)
              }}
            />
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      {failure && (
        <p className="text-xs text-destructive" role="alert">
          {failure}
        </p>
      )}

      <CreateOrganizationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => {
          // The creation goes through the API and not through the
          // plugin's own endpoint, so the plugin's listener never
          // fires and the list has to be refreshed by hand.
          void organizations.refetch()
        }}
      />
    </>
  )
}

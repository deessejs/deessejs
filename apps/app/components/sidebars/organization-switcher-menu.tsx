"use client"

import Link from "next/link"
import { CheckIcon, BoxesIcon, PlusIcon } from "lucide-react"
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@workspace/ui/components/dropdown-menu"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { ORGANIZATIONS_PATH } from "@/lib/workspace-paths"

type OrganizationOption = { id: string; name: string; slug: string; logo?: string | null | undefined }

export function OrganizationSwitcherMenu({
  organizations, isPending, hasError, activeOrganization, activeOrganizationId, slug, onSwitch, onCreate,
}: {
  organizations: OrganizationOption[]
  isPending: boolean
  hasError: boolean
  activeOrganization: boolean
  activeOrganizationId?: string | null | undefined
  slug: string | null
  onSwitch: (organization: OrganizationOption) => void | Promise<void>
  onCreate: () => void
}) {
  return (
    <DropdownMenuContent align="start" className="min-w-56">
              <DropdownMenuLabel>Organizations</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {isPending && (
                <DropdownMenuItem disabled aria-busy="true">
                  <Skeleton className="h-4 w-32" />
                  <span className="sr-only">Loading organizations</span>
                </DropdownMenuItem>
              )}
              {hasError && (
                <DropdownMenuItem disabled>
                  Your organizations could not be loaded.
                </DropdownMenuItem>
              )}
              {!isPending &&
                !hasError &&
                organizations.map((organization) => {
                  const isCurrent = activeOrganization
                    ? organization.id === activeOrganizationId
                    : organization.slug === slug
                  return (
                    <DropdownMenuItem
                      key={organization.id}
                      aria-current={isCurrent ? "page" : undefined}
                      onSelect={async () => {
                        await onSwitch(organization)
                      }}
                    >
                      <CheckIcon
                        className={isCurrent ? "opacity-100" : "opacity-0"}
                        aria-hidden
                      />
                      <span className="flex-1 truncate">
                        {organization.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        /{organization.slug}
                      </span>
                    </DropdownMenuItem>
                  )
                })}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={ORGANIZATIONS_PATH}>
                  <BoxesIcon aria-hidden />
                  All organizations
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  // The sheet closes first: on a narrow viewport the
                  // dialog would otherwise open inside the sheet's
                  // modal.
                  onCreate()
                }}
              >
                <PlusIcon aria-hidden />
                Create an organization
              </DropdownMenuItem>
    </DropdownMenuContent>
  )
}

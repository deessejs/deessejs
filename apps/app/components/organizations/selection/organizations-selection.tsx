"use client"

import { useCallback, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  workspaceBillingSettingsPath,
  workspaceHomePath,
} from "@/lib/workspace-paths"
import {
  CreateOrganizationDialog,
  type CreateOrganizationResult,
} from "@/components/organizations/create-organization-dialog"
import type { SwitchOrganizationResult } from "@/components/sidebars/organization-switcher"
import type { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"
import { OrganizationsCards } from "@/components/organizations/selection/organizations-cards"
import {
  OrganizationsSelectionStatus,
  OrganizationsToolbar,
} from "@/components/organizations/selection/organizations-selection-controls"

type OrganizationsQuery = ReturnType<typeof useMyOrganizationsWithPlans>
type Organization = NonNullable<
  OrganizationsQuery["data"]
>["organizations"][number]
const emptyOrganizations: Organization[] = []

export function OrganizationsSelection({
  organizations,
  onChoose,
  onCreate,
}: {
  organizations: OrganizationsQuery
  onChoose: (organizationId: string) => Promise<SwitchOrganizationResult>
  onCreate: (name: string) => Promise<CreateOrganizationResult>
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isProIntent = searchParams.get("intent") === "pro"
  const [query, setQuery] = useState("")
  const [failure, setFailure] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const list = organizations.data?.organizations ?? emptyOrganizations
  const needle = query.trim().toLowerCase()
  const filtered = needle
    ? list.filter(
        (organization) =>
          organization.name.toLowerCase().includes(needle) ||
          organization.slug.toLowerCase().includes(needle)
      )
    : list

  const choose = useCallback(
    async (organizationId: string, slug: string) => {
      setFailure(null)
      const result = await onChoose(organizationId)
      if (!result.ok) {
        setFailure(result.message ?? "The organization could not be selected.")
        return
      }
      router.push(
        isProIntent
          ? `${workspaceBillingSettingsPath(slug)}?intent=pro`
          : workspaceHomePath(slug)
      )
    },
    [isProIntent, onChoose, router]
  )

  return (
    <>
      <OrganizationsToolbar
        isProIntent={isProIntent}
        query={query}
        onQueryChange={setQuery}
        onCreate={() => setDialogOpen(true)}
      />
      <OrganizationsSelectionStatus
        organizations={organizations}
        list={list}
        filtered={filtered}
        failure={failure}
      />
      <OrganizationsCards organizations={filtered} onChoose={choose} />
      <CreateOrganizationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreate={onCreate}
        onCreated={() => void organizations.refetch()}
      />
    </>
  )
}

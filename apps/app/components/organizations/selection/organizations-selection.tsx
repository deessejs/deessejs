"use client"

import { useCallback, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { client } from "@/lib/client"
import {
  workspaceBillingSettingsPath,
  workspaceHomePath,
} from "@/lib/workspace-paths"
import { CreateOrganizationDialog } from "@/components/organizations/create-organization-dialog"
import { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"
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

export function OrganizationsSelection() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isProIntent = searchParams.get("intent") === "pro"
  const organizations = useMyOrganizationsWithPlans()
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
      try {
        const { error: refusal } = await client.auth.organization.setActive({
          organizationId,
        })
        if (refusal) {
          setFailure(
            refusal.message ?? "The organization could not be selected."
          )
          return
        }
      } catch {
        setFailure("The organization could not be selected.")
        return
      }
      router.push(
        isProIntent
          ? `${workspaceBillingSettingsPath(slug)}?intent=pro`
          : workspaceHomePath(slug)
      )
    },
    [isProIntent, router]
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
        onCreated={() => void organizations.refetch()}
      />
    </>
  )
}

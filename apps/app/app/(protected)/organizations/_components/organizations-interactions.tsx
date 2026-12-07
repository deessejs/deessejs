"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { client } from "@/lib/client"
import {
  workspaceBillingSettingsPath,
  workspaceHomePath,
} from "@/lib/workspace-paths"
import { CreateOrganizationDialog } from "@/components/organizations/create-organization-dialog"
import { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"

type OrganizationsQuery = ReturnType<typeof useMyOrganizationsWithPlans>
type Organization = NonNullable<
  OrganizationsQuery["data"]
>["organizations"][number]
const emptyOrganizations: Organization[] = []

type OrganizationsContextValue = {
  isProIntent: boolean
  organizations: OrganizationsQuery
  list: Organization[]
  filtered: Organization[]
  query: string
  setQuery: Dispatch<SetStateAction<string>>
  failure: string | null
  choose: (organizationId: string, slug: string) => Promise<void>
  openCreate: () => void
}

export const OrganizationsContext =
  createContext<OrganizationsContextValue | null>(null)

export function OrganizationsInteractionsProvider({
  children,
}: {
  children: ReactNode
}) {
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
  const openCreate = useCallback(() => setDialogOpen(true), [])
  const contextValue = useMemo(
    () => ({
      isProIntent,
      organizations,
      list,
      filtered,
      query,
      setQuery,
      failure,
      choose,
      openCreate,
    }),
    [
      choose,
      failure,
      filtered,
      isProIntent,
      list,
      openCreate,
      organizations,
      query,
    ]
  )

  return (
    <OrganizationsContext.Provider value={contextValue}>
      {children}
      <CreateOrganizationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => {
          void organizations.refetch()
        }}
      />
    </OrganizationsContext.Provider>
  )
}

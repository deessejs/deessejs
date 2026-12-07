"use client"

import { Button } from "@workspace/ui/components/button"
import { CardGridSkeleton } from "@/components/loading/page-skeleton"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { PlusIcon, SearchIcon } from "lucide-react"
import type { useMyOrganizationsWithPlans } from "@/hooks/organizations/use-my-organizations-with-plans"

type OrganizationsQuery = ReturnType<typeof useMyOrganizationsWithPlans>
type Organization = NonNullable<
  OrganizationsQuery["data"]
>["organizations"][number]

export function OrganizationsToolbar({
  isProIntent,
  query,
  onQueryChange,
  onCreate,
}: {
  isProIntent: boolean
  query: string
  onQueryChange: (value: string) => void
  onCreate: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-x-2 md:gap-x-3">
      {isProIntent ? (
        <p className="text-sm text-muted-foreground">
          Choose an organization for Pro billing, or create one first.
        </p>
      ) : null}
      <InputGroup className="w-full md:w-64">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          placeholder="Search for an organization"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </InputGroup>
      <Button onClick={onCreate}>
        <PlusIcon aria-hidden />
        New organization
      </Button>
    </div>
  )
}

export function OrganizationsSelectionStatus({
  organizations,
  list,
  filtered,
  failure,
}: {
  organizations: OrganizationsQuery
  list: Organization[]
  filtered: Organization[]
  failure: string | null
}) {
  return (
    <>
      {failure ? (
        <p className="text-sm text-destructive" role="alert">
          {failure}
        </p>
      ) : null}
      {organizations.isPending ? (
        <CardGridSkeleton label="Loading organizations" count={3} />
      ) : null}
      {organizations.error ? (
        <p className="text-sm text-destructive" role="alert">
          Your organizations could not be loaded.
        </p>
      ) : null}
      {!organizations.isPending && !organizations.error ? (
        <p className="text-sm text-muted-foreground">
          {list.length === 0
            ? "You have no organization yet. Create one to get started."
            : filtered.length === 0
              ? "No organization matches your search."
              : ""}
        </p>
      ) : null}
    </>
  )
}

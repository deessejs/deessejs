"use client"

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { AddOrganizationBlockDialog } from "./add-organization-block-dialog"
import { SubmitOrganizationBlockDialog } from "./submit-organization-block-dialog"
import type { OrganizationBlock } from "./organization-block-types"

export type OrganizationBlockActions = {
  canManage: boolean
  organizationName: string
  organizationSlug: string
  openAdd: () => void
  openSubmit: (block: OrganizationBlock) => void
}

export const OrganizationBlockActionsContext =
  createContext<OrganizationBlockActions | null>(null)

export function OrganizationBlockInteractionsProvider({
  children,
}: {
  children: ReactNode
}) {
  const { slug, name, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const router = useRouter()
  const searchParams = useSearchParams()
  const [addOpen, setAddOpen] = useState(searchParams.get("create") === "1")
  const [selectedBlock, setSelectedBlock] = useState<OrganizationBlock | null>(
    null
  )
  const openAdd = useCallback(() => setAddOpen(true), [])
  const contextValue = useMemo(
    () => ({
      canManage,
      organizationName: name,
      organizationSlug: slug,
      openAdd,
      openSubmit: setSelectedBlock,
    }),
    [canManage, name, openAdd, slug]
  )

  return (
    <OrganizationBlockActionsContext.Provider value={contextValue}>
      {children}
      {canManage ? (
        <>
          <AddOrganizationBlockDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            organizationSlug={slug}
            onCreated={() => router.refresh()}
          />
          {selectedBlock ? (
            <SubmitOrganizationBlockDialog
              open
              onOpenChange={(open) => {
                if (!open) setSelectedBlock(null)
              }}
              organizationSlug={slug}
              block={selectedBlock}
              onSubmitted={() => router.refresh()}
            />
          ) : null}
        </>
      ) : null}
    </OrganizationBlockActionsContext.Provider>
  )
}

export function OrganizationBlockCreateButton() {
  const actions = useContext(OrganizationBlockActionsContext)
  if (!actions) {
    throw new Error("OrganizationBlockCreateButton requires its provider")
  }
  const { canManage, openAdd } = actions
  if (!canManage) return null

  return (
    <Button onClick={openAdd}>
      <PlusIcon aria-hidden />
      Add block
    </Button>
  )
}

export function OrganizationBlockEmptyState() {
  const actions = useContext(OrganizationBlockActionsContext)
  if (!actions) {
    throw new Error("OrganizationBlockEmptyState requires its provider")
  }
  const { canManage, openAdd } = actions

  return (
    <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <h3 className="text-lg font-semibold">No blocks yet</h3>
      <p className="max-w-md text-sm text-muted-foreground">
        {canManage
          ? "Import a public GitHub repository containing deesse-block.json to create the first private block."
          : "An organization owner or admin can import the first block."}
      </p>
      {canManage ? (
        <Button onClick={openAdd}>
          <PlusIcon aria-hidden />
          Add your first block
        </Button>
      ) : null}
    </section>
  )
}

export function OrganizationBlocksDescription() {
  const actions = useContext(OrganizationBlockActionsContext)
  if (!actions) {
    throw new Error("OrganizationBlocksDescription requires its provider")
  }
  const { organizationName } = actions
  return (
    <p className="text-sm text-muted-foreground">
      DeesseJS capabilities managed by {organizationName}.
    </p>
  )
}

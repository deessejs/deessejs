"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { AddOrganizationBlockDialog } from "@/components/organizations/blocks/add-organization-block-dialog"
import { importOrganizationBlock } from "@/lib/organization-block-calls"

export function OrganizationBlockCreateButton() {
  const { slug, role } = useOrganization()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(searchParams.get("create") === "1")
  if (!hasManagingRole(role)) return null

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon aria-hidden />
        Add block
      </Button>
      <AddOrganizationBlockDialog
        open={open}
        onOpenChange={setOpen}
        onImport={(value) => importOrganizationBlock(slug, value)}
        onCreated={() => router.refresh()}
      />
    </>
  )
}

export function OrganizationBlockEmptyState() {
  const { slug, role } = useOrganization()
  const router = useRouter()
  const canManage = hasManagingRole(role)
  const [open, setOpen] = useState(false)

  return (
    <>
      <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">No blocks yet</h3>
        <p className="max-w-md text-sm text-muted-foreground">
          {canManage
            ? "Import a public GitHub repository containing deesse-block.json to create the first private block."
            : "An organization owner or admin can import the first block."}
        </p>
        {canManage ? (
          <Button onClick={() => setOpen(true)}>
            <PlusIcon aria-hidden />
            Add your first block
          </Button>
        ) : null}
      </section>
      {canManage ? (
        <AddOrganizationBlockDialog
          open={open}
          onOpenChange={setOpen}
          onImport={(value) => importOrganizationBlock(slug, value)}
          onCreated={() => router.refresh()}
        />
      ) : null}
    </>
  )
}

export function OrganizationBlocksDescription() {
  const { name } = useOrganization()
  return (
    <p className="text-sm text-muted-foreground">
      DeesseJS capabilities managed by {name}.
    </p>
  )
}

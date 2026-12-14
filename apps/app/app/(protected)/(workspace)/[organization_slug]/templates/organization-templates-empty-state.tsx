"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { CreateOrganizationTemplateDialog } from "@/app/(protected)/(workspace)/[organization_slug]/templates/create-organization-template-dialog"

export function OrganizationTemplatesEmptyState() {
  const { slug, role } = useOrganization()
  const router = useRouter()
  const canManage = hasManagingRole(role)
  const [open, setOpen] = useState(false)

  return (
    <>
      <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">No templates yet</h3>
        <p className="max-w-md text-sm text-muted-foreground">
          {canManage
            ? "Add a public GitHub repository to create the first private template for this organization."
            : "An organization owner or admin can add the first private template."}
        </p>
        {canManage ? (
          <Button onClick={() => setOpen(true)}>
            <PlusIcon aria-hidden />
            Add your first template
          </Button>
        ) : null}
      </section>
      {canManage ? (
        <CreateOrganizationTemplateDialog
          open={open}
          onOpenChange={setOpen}
          organizationSlug={slug}
          onCreated={() => router.refresh()}
        />
      ) : null}
    </>
  )
}

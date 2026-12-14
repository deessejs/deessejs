"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { CreateOrganizationTemplateDialog } from "@/app/(protected)/(workspace)/[organization_slug]/templates/create-organization-template-dialog"

export function OrganizationTemplateCreateButton() {
  const { slug, role } = useOrganization()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(searchParams.get("create") === "1")
  if (!hasManagingRole(role)) return null

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon aria-hidden />
        Add template
      </Button>
      <CreateOrganizationTemplateDialog
        open={open}
        onOpenChange={setOpen}
        organizationSlug={slug}
        onCreated={() => router.refresh()}
      />
    </>
  )
}

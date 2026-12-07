"use client"

import { useContext } from "react"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { OrganizationTemplateActionsContext } from "./organization-template-interactions"

export function OrganizationTemplatesEmptyState() {
  const actions = useContext(OrganizationTemplateActionsContext)
  if (!actions) {
    throw new Error("OrganizationTemplatesEmptyState requires its provider")
  }
  const { canManage, openCreate } = actions

  return (
    <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <h3 className="text-lg font-semibold">No templates yet</h3>
      <p className="max-w-md text-sm text-muted-foreground">
        {canManage
          ? "Add a public GitHub repository to create the first private template for this organization."
          : "An organization owner or admin can add the first private template."}
      </p>
      {canManage ? (
        <Button onClick={openCreate}>
          <PlusIcon aria-hidden />
          Add your first template
        </Button>
      ) : null}
    </section>
  )
}

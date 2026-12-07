"use client"

import { useContext } from "react"
import { OrganizationTemplateActionsContext } from "./organization-template-interactions"

export function OrganizationTemplatesDescription() {
  const actions = useContext(OrganizationTemplateActionsContext)
  if (!actions) {
    throw new Error("OrganizationTemplatesDescription requires its provider")
  }
  const { organizationName } = actions

  return (
    <p className="text-sm text-muted-foreground">
      Private templates for {organizationName}. Only members of this
      organization can see them.
    </p>
  )
}

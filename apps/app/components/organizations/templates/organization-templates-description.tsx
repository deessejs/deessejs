"use client"

import { useOrganization } from "@/hooks/workspace/use-organization"

export function OrganizationTemplatesDescription() {
  const { name } = useOrganization()

  return (
    <p className="text-sm text-muted-foreground">
      Private templates for {name}. Only members of this organization can see
      them.
    </p>
  )
}

"use client"

import { useContext } from "react"

import { OrganizationContext } from "@/components/providers/organization-provider"

export function useOrganization() {
  const organization = useContext(OrganizationContext)
  if (!organization) {
    throw new Error(
      "useOrganization must be used within an OrganizationProvider",
    )
  }
  return organization
}

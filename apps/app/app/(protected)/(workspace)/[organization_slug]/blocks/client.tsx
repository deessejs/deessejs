"use client"

import type { ComponentProps } from "react"
import {
  importOrganizationBlock,
  submitOrganizationBlock,
} from "@/lib/organization-block-calls"
import {
  OrganizationBlockCreateButton,
  OrganizationBlockEmptyState,
} from "@/components/organizations/blocks/organization-block-interactions"
import { OrganizationBlocksCatalog } from "@/components/organizations/blocks/organization-blocks-catalog"

export function OrganizationBlockCreateClient({
  organizationSlug,
  canManage,
}: {
  organizationSlug: string
  canManage: boolean
}) {
  return (
    <OrganizationBlockCreateButton
      canManage={canManage}
      onImport={(value) => importOrganizationBlock(organizationSlug, value)}
    />
  )
}

export function OrganizationBlockEmptyStateClient({
  organizationSlug,
  canManage,
}: {
  organizationSlug: string
  canManage: boolean
}) {
  return (
    <OrganizationBlockEmptyState
      canManage={canManage}
      onImport={(value) => importOrganizationBlock(organizationSlug, value)}
    />
  )
}

export function OrganizationBlocksClient({
  organizationSlug,
  blocks,
  canManage,
}: {
  organizationSlug: string
  blocks: ComponentProps<typeof OrganizationBlocksCatalog>["blocks"]
  canManage: boolean
}) {
  return (
    <OrganizationBlocksCatalog
      blocks={blocks}
      canManage={canManage}
      onSubmitBlock={(blockId, ref) =>
        submitOrganizationBlock(organizationSlug, blockId, ref)
      }
    />
  )
}

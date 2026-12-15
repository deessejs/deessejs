"use server"

import { ORPCError } from "@orpc/client"
import type { FormValues } from "@/components/organizations/blocks/add-organization-block-form"
import type { OrganizationBlockCallResult } from "@/components/organizations/blocks/organization-block-types"
import { orpc } from "@/lib/orpc"

export async function importOrganizationBlock(
  organizationSlug: string,
  value: FormValues
): Promise<OrganizationBlockCallResult> {
  try {
    await orpc.organization.blocks.create({
      organizationSlug,
      ...value,
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, code: error instanceof ORPCError ? error.code : null }
  }
}

export async function submitOrganizationBlock(
  organizationSlug: string,
  blockId: string,
  ref: string
): Promise<OrganizationBlockCallResult> {
  try {
    await orpc.organization.blocks.submit({
      organizationSlug,
      blockId,
      ref,
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, code: error instanceof ORPCError ? error.code : null }
  }
}

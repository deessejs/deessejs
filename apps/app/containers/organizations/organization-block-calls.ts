import { client } from "@/lib/client"
import { ORPCError } from "@orpc/client"
import type { FormValues } from "@/components/organizations/blocks/add-organization-block-form"

export type OrganizationBlockCallResult =
  | { ok: true }
  | { ok: false; code: string | null }

export async function importOrganizationBlock(
  organizationSlug: string,
  value: FormValues
): Promise<OrganizationBlockCallResult> {
  try {
    await client.rpc.organization.blocks.create({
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
    await client.rpc.organization.blocks.submit({
      organizationSlug,
      blockId,
      ref,
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, code: error instanceof ORPCError ? error.code : null }
  }
}

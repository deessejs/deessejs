import { createAuthenticatedORPCClient } from "@/api/client.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"
import { signedInToken } from "@/commands/organization/shared.js"

export const organizationClient = () =>
  createAuthenticatedORPCClient(signedInToken())

export function formatOrganizationTemplateInfo(
  template: OrganizationTemplateV1Type
): string {
  const lines: string[] = []
  lines.push(`Organization-owned template: ${template.name} (${template.slug})`)
  lines.push(
    template.canonicalUrl
      ? `Repository: ${template.canonicalUrl}`
      : `Source: managed archive${
          template.installable
            ? " (release ready)"
            : " (not installable until first release)"
        }`
  )
  lines.push(
    `Publication state: ${
      template.currentlyPublished
        ? "current"
        : (template.publication?.publicationState ?? "unpublished")
    }`
  )
  lines.push(
    `Review status: ${template.publication?.reviewStatus ?? "not submitted"}`
  )
  if (template.publication?.reviewReason)
    lines.push(`Review reason: ${template.publication.reviewReason}`)
  return lines.join("\n")
}

import ora from "ora"

import {
  createAuthenticatedORPCClient,
  type ORPCClient,
} from "../../../api/client.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"
import {
  reportAction,
  reportError,
  signedInToken,
} from "../shared.js"

type OrganizationTemplate = OrganizationTemplateV1Type

export async function runOrganizationTemplateAction(
  json: boolean,
  message: string,
  action: (client: ORPCClient, complete: () => void) => Promise<void>
): Promise<void> {
  let client: ORPCClient
  try {
    client = createAuthenticatedORPCClient(signedInToken())
  } catch (error) {
    reportError(error, json)
  }
  const spinner = json ? null : ora(message).start()
  await reportAction(
    () => action(client, () => spinner?.succeed()),
    json,
    null
  )
}

export function printOrganizationTemplateInfo(
  template: OrganizationTemplate
): void {
  console.log(
    `Organization-owned template: ${template.name} (${template.slug})`
  )
  console.log(
    template.canonicalUrl
      ? `Repository: ${template.canonicalUrl}`
      : `Source: managed archive${
          template.installable
            ? " (release ready)"
            : " (not installable until first release)"
        }`
  )
  console.log(
    `Publication state: ${
      template.currentlyPublished
        ? "current"
        : (template.publication?.publicationState ?? "unpublished")
    }`
  )
  console.log(
    `Review status: ${template.publication?.reviewStatus ?? "not submitted"}`
  )
  if (template.publication?.reviewReason)
    console.log(`Review reason: ${template.publication.reviewReason}`)
}

import { success } from "../../output/lifecycle.js"
import { publishManagedRelease } from "../../utils/publish-release.js"

type PublishOptions = { slug: string; destination: string }

async function publishAction(kind: "template" | "block", options: PublishOptions) {
  const release = await publishManagedRelease({
    kind,
    slug: options.slug,
    destination: options.destination,
  })
  return success({ slug: options.slug, result: { ok: true, kind, ...release } })
}

export const executeTemplatePublish = (_: unknown, options: PublishOptions) =>
  publishAction("template", options)

export const executeBlockPublish = (_: unknown, options: PublishOptions) =>
  publishAction("block", options)

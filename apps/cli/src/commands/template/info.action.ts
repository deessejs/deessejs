import { success } from "../../output/lifecycle.js"
import { templateInvalid } from "../../errors/index.js"
import { resolveTemplateSource, type TemplateSource } from "../../utils/resolve-template.js"
import {
  resolveManagedTemplateInstallationPlan,
  resolveTemplateDescriptorInfo,
} from "../../utils/template-plan.js"
import { readAuth } from "../../lib/auth/store/store.js"
import { ensurePaidPlatformTemplateAccess } from "../../utils/paid-template-access.js"

type ResolvedTemplate = Awaited<ReturnType<typeof resolveTemplateSource>>

function getTemplateRef(template: TemplateSource, requestedRef: string | undefined) {
  if (template.community && requestedRef) {
    throw templateInvalid(
      template.slug,
      "published community templates use their approved revision; remove --ref"
    )
  }
  return template.community ? template.sourceCommit : requestedRef
}

async function resolveInfoForTemplate(
  resolved: ResolvedTemplate,
  requestedRef: string | undefined
) {
  if (resolved.template.sourceType === "managed") {
    if (requestedRef) {
      throw templateInvalid(
        resolved.template.slug,
        "managed templates use their published version; remove --ref"
      )
    }
    const auth = readAuth()
    await ensurePaidPlatformTemplateAccess({
      slug: resolved.template.slug,
      requiresManaged: resolved.template.requiresManaged,
      accessToken: auth?.access_token,
    })
    const managed = await resolveManagedTemplateInstallationPlan({
      slug: resolved.template.slug,
      ...(auth ? { accessToken: auth.access_token } : {}),
    })
    if (!managed.plan) {
      throw templateInvalid(
        resolved.template.slug,
        "no managed release has been published yet"
      )
    }
    return {
      descriptor: managed.plan.descriptor,
      source: managed.plan.source,
      preview: managed.preview,
    }
  }
  if (!resolved.template.owner || !resolved.template.repo) {
    throw templateInvalid(
      resolved.template.slug,
      "this template has no GitHub source"
    )
  }
  return {
    ...(await resolveTemplateDescriptorInfo(
      `${resolved.template.owner}/${resolved.template.repo}`,
      getTemplateRef(resolved.template, requestedRef)
    )),
    preview: null,
  }
}

export async function executeTemplateInfo(
  _: unknown,
  slugOrUrl: string,
  opts: { ref?: string; refresh?: boolean }
) {
  const resolved = await resolveTemplateSource(slugOrUrl, {
    skipVersionCheck: true,
    fastCatalogLookup: true,
    useLocalCache: true,
    refresh: opts.refresh ?? false,
  })
  const info = await resolveInfoForTemplate(resolved, opts.ref)
  const installSource = resolved.directRepository
    ? `https://github.com/${resolved.directRepository.fullName}`
    : resolved.template.slug
  const refOption =
    opts.ref && !resolved.template.community ? ` --ref ${opts.ref}` : ""
  const installCommand = `deessejs templates init ${installSource}${refOption}`
  return success({ info, installCommand })
}

import { command } from "../../lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Outcome,
  type Invocation,
} from "../../output/lifecycle.js"
import { formatTemplateInfo } from "../../output/table.js"
import { templateInvalid } from "../../errors/index.js"
import {
  resolveTemplateSource,
  type TemplateSource,
} from "../../utils/resolve-template.js"
import {
  resolveManagedTemplateInstallationPlan,
  resolveTemplateDescriptorInfo,
} from "../../utils/template-plan.js"
import { readAuth } from "../../lib/auth/store/store.js"
import { ensurePaidPlatformTemplateAccess } from "../../utils/paid-template-access.js"
import type { NormalizedTemplateDescriptorV1 } from "@workspace/registry"

const output = commandOutput<
  Outcome<{
    info: {
      descriptor: NormalizedTemplateDescriptorV1
      source: { repository: string; revision?: string }
      preview: string | null
    }
    installCommand: string
  }>
>({
  start: "Fetching template details...",
  success: {
    json: ({ info }) =>
      json({
        descriptor: info.descriptor,
        source: info.source,
        ...(info.preview ? { previewImageUrl: info.preview } : {}),
      }),
    text: ({ info, installCommand }) =>
      text(
        formatTemplateInfo(info.descriptor, info.source) +
          (info.preview ? `Preview: ${info.preview}\n` : "") +
          "\nInstall: " +
          installCommand
      ),
  },
})

export const infoCommand = command({
  name: "info",
  output,
  handler: async (
    _context: Invocation,
    slugOrUrl: string,
    opts: { ref?: string; refresh?: boolean }
  ) => {
    type ResolvedTemplate = Awaited<ReturnType<typeof resolveTemplateSource>>
    const getTemplateRef = (
      template: TemplateSource,
      requestedRef: string | undefined
    ): string | undefined => {
      if (template.community && requestedRef) {
        throw templateInvalid(
          template.slug,
          "published community templates use their approved revision; remove --ref"
        )
      }
      return template.community ? template.sourceCommit : requestedRef
    }
    const resolveInfoForTemplate = async (
      resolved: ResolvedTemplate,
      requestedRef: string | undefined
    ) => {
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
  },
})
  .description("Show details for one template")
  .argument(
    "<slug-or-github-url>",
    "template slug or HTTPS URL to a GitHub repository"
  )
  .option(
    "--ref <branch>",
    "Git ref to inspect (default: the repository's default branch)"
  )
  .option("--refresh", "Bypass and refresh the local catalog cache")

import type { Outcome, Invocation } from "../../output/lifecycle.js"
import type { TemplateSummary } from "../../api/index.js"
import type { PackageManagerInfo, PackageManager } from "../../utils/detect-pm.js"
import type { NormalizedTemplateDescriptorV1 } from "@workspace/registry"

export type ExecuteTemplateList = (
  _: unknown,
  options: { category?: string; refresh?: boolean }
) => Promise<
  Outcome<{ templates: TemplateSummary[]; category: string | undefined }>
>

export type ExecuteTemplateInfo = (
  _: unknown,
  slugOrUrl: string,
  opts: { ref?: string; refresh?: boolean }
) => Promise<
  Outcome<{
    info: {
      descriptor: NormalizedTemplateDescriptorV1
      source: { repository: string; revision?: string }
      preview: string | null
    }
    installCommand: string
  }>
>

export type InitCommandOptions = {
  pm?: string
  dir?: string
  ref?: string
  organization?: string
  install: boolean
  force?: boolean
}

export type ExecuteTemplateInit = (
  ctx: Invocation,
  slugOrUrl: string,
  options: InitCommandOptions
) => Promise<
  Outcome<{
    payload: {
      packageManager?: PackageManager | null
      ok: true
      slug: string
      dir: string
      ref: string
      installed: boolean
    }
    pm: PackageManagerInfo | null
    needsInstall: boolean
  }>
>

export type ExecuteTemplateReleases = (
  _: unknown,
  slug: string | undefined,
  options: { organization?: string }
) => Promise<
  Outcome<{
    releases: Array<{
      slug: string
      version: string
      kind: string
      ownerType: string
      hasPreview: boolean
    }>
  }>
>

export type ExecuteTemplatePublish = (
  _: unknown,
  options: { slug: string; destination: string }
) => Promise<
  Outcome<{
    slug: string
    result: {
      ok: true
      kind: "template" | "block"
      alreadyPublished: boolean
      version: string
      digest: string
      createdAt?: string
      id?: string
    }
  }>
>


export type ExecuteTemplateVersion = () => Promise<
  Outcome<{ previousVersion: string; version: string }>
>

import type { Outcome } from "../../../output/lifecycle.js"
import type {
  OrganizationTemplateCategoryV1Type,
  OrganizationTemplateV1Type,
} from "@workspace/contracts/v1"

export type ExecuteOrganizationTemplateList = (
  _: unknown,
  organizationSlug: string
) => Promise<Outcome<{ templates: OrganizationTemplateV1Type[] }>>

export type ExecuteOrganizationTemplateInfo = (
  _: unknown,
  organizationSlug: string,
  slug: string
) => Promise<Outcome<{ template: OrganizationTemplateV1Type }>>

export type ExecuteOrganizationTemplateRequestListing = (
  _: unknown,
  organizationSlug: string,
  slug: string
) => Promise<
  Outcome<{ submission: { id: string; sourceCommit: string }; slug: string }>
>

export type ExecuteOrganizationTemplateAdd = (
  _: unknown,
  organizationSlug: string,
  options: {
    slug: string
    name: string
    repository?: string
    source: "github" | "managed"
    description?: string
    category: OrganizationTemplateCategoryV1Type
    label?: string[]
    license?: string
  }
) => Promise<
  Outcome<{
    template: { id: string; slug: string; name: string }
    ownership: "organization"
    publication: "unpublished"
    organizationSlug: string
  }>
>

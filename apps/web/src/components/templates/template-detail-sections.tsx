import Link from "next/link"
import Image from "next/image"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import type { CatalogTemplate as Template } from "@/lib/templates/catalog"
import { isCommunityTemplate } from "@/lib/templates/catalog"
import { SUBMIT_TEMPLATE_URL } from "@/lib/templates/urls"
import { CopyButton } from "./copy-button.js"
import { TemplateLabels } from "./template-labels.js"

export const CommunityTemplateBadge = ({ isCommunity }: { isCommunity: boolean }) =>
  isCommunity ? (
    <Badge variant="secondary" className="w-fit">
      Community template
    </Badge>
  ) : null

// Platform demos follow the {slug}.deessejs.com convention. Deriving the URL
// keeps the convention implicit and makes new templates pick up their demo.
export const TemplateDemoButton = ({ template }: { template: Template }) =>
  isCommunityTemplate(template) ? null : (
    <Button asChild>
      <Link
        href={`https://${template.slug}.deessejs.com`}
        target="_blank"
        rel="noopener noreferrer"
      >
        View demo
      </Link>
    </Button>
  )

export const TemplateSourceButton = ({
  sourceUrl,
}: {
  sourceUrl: string | undefined
}) =>
  sourceUrl ? (
    <Button variant="outline" asChild>
      <Link href={sourceUrl} target="_blank" rel="noopener noreferrer">
        View source
      </Link>
    </Button>
  ) : null

export const TemplateAboutSection = ({
  template,
  installable,
}: {
  template: Template
  installable: boolean
}) =>
  installable ? (
    <section className="flex flex-col gap-3">
      <h2 className="text-label-14 text-muted-foreground">About</h2>
      <p className="text-copy-16 text-foreground">{template.description}</p>
    </section>
  ) : (
    <section className="flex flex-col gap-3">
      <h2 className="text-label-14 text-muted-foreground">Install</h2>
      <p className="text-copy-14 text-muted-foreground">
        The first managed release has not been published yet.
      </p>
    </section>
  )

export const TemplateSourceSection = ({
  sourceUrl,
}: {
  sourceUrl: string | undefined
}) => (
  <section className="flex flex-col gap-3">
    <h2 className="text-label-14 text-muted-foreground">Source</h2>
    <p className="text-copy-14">
      {sourceUrl ? (
        <Link
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline-offset-4 hover:underline"
        >
          {sourceUrl.replace(/^https:\/\/github\.com\//, "github.com/")}
        </Link>
      ) : (
        <span className="text-muted-foreground">Managed release archive</span>
      )}
    </p>
  </section>
)

export const SubmitTemplateCta = ({ isCommunity }: { isCommunity: boolean }) =>
  isCommunity ? null : (
    <Link
      href={SUBMIT_TEMPLATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Submit your template to the registry"
      className="flex flex-col items-start gap-3 rounded-none border-t border-border bg-background p-4 transition-colors hover:bg-accent/30 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <span className="text-label-14 font-semibold tracking-tight text-foreground">
          Ship your template to the registry
        </span>
        <span className="text-copy-13 text-muted-foreground">
          Open a PR on deessejs/deessejs. Slug, category, and labels are
          collected via the form.
        </span>
      </div>
      <span className="text-label-14 whitespace-nowrap text-foreground underline-offset-4 group-hover:underline">
        Submit your template →
      </span>
    </Link>
  )

export const PublisherDetail = ({ template }: { template: Template }) =>
  isCommunityTemplate(template) ? (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">Publisher</dt>
      <dd className="truncate text-foreground">{template.organizationName}</dd>
    </div>
  ) : null

export const OwnerDetail = ({ template }: { template: Template }) =>
  template.owner ? (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">Owner</dt>
      <dd className="truncate text-foreground">
        <Link
          href={`https://github.com/${template.owner}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
        >
          {template.owner}
        </Link>
      </dd>
    </div>
  ) : null

export const RepoDetail = ({
  template,
  sourceUrl,
}: {
  template: Template
  sourceUrl: string | undefined
}) =>
  template.repo && sourceUrl ? (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">Repo</dt>
      <dd className="truncate text-foreground">
        <Link
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline-offset-4 hover:underline dark:text-blue-400"
        >
          {template.repo}
        </Link>
      </dd>
    </div>
  ) : null

export const TemplateHeroPreview = ({ template }: { template: Template }) => {
  const previewImageUrl =
    "previewImageUrl" in template ? template.previewImageUrl : undefined
  const imageUrl = previewImageUrl ?? template.image

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border bg-muted/40">
      {imageUrl ? (
        <Image
          src={imageUrl}
          unoptimized={Boolean(previewImageUrl)}
          alt={`${template.name} preview`}
          fill
          sizes="(max-width: 768px) 100vw, 896px"
          className="object-cover"
        />
      ) : null}
    </div>
  )
}

export const TemplateInstallAccessNote = ({ access }: { access?: "free" | "paid" }) =>
  access === "paid" ? (
    <p className="text-copy-14 text-muted-foreground">
      CLI initialization requires an authenticated CLI session, an active
      organization, and an assigned Pro seat.
    </p>
  ) : null

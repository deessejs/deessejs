import Link from "next/link"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"

import type { CatalogTemplate as Template } from "@/lib/templates/catalog"
import { isCommunityTemplate } from "@/lib/templates/catalog"
import { SUBMIT_TEMPLATE_URL } from "@/lib/templates/urls"
import Image from "next/image"
import { TemplateLabels } from "./template-labels"
import { CopyButton } from "./copy-button"
import { TemplateReadme } from "./template-readme"
import { TemplateProBadge } from "./template-pro-badge"

export type TemplateDetailProps = {
  template: Template
  className?: string
}

const TemplateHeroPreview = ({ template }: { template: Template }) => {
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

const TemplateInstallAccessNote = ({ access }: { access?: "free" | "paid" }) =>
  access === "paid" ? (
    <p className="text-copy-14 text-muted-foreground">
      CLI initialization requires an authenticated CLI session, an active
      organization, and an assigned Pro seat.
    </p>
  ) : null

/**
 * Single-template detail view at /templates/[template_slug].
 *
 * Layout (Vercel-style):
 *
 *   ┌─ Breadcrumb ───────────────────────────────┐
 *   │  Templates  /  {name}                       │
 *   ├────────────────────────────────────────────┤
 *   │  Title                  [Install CLI] [VS]  │
 *   │  Description                                │
 *   ├────────────────────────────────────────────┤
 *   │  Preview image 16:9                         │
 *   ├────────────────────────────────────────────┤
 *   │  Body (2 columns on lg):                    │
 *   │   ┌─ main ───────────────┐ ┌─ sidebar ──┐  │
 *   │   │  About              │ │  Quick     │  │
 *   │   │  Overview (README)   │ │  start     │  │
 *   │   │  Install            │ │  Details   │  │
 *   │   │  Source             │ │            │  │
 *   │   │  Labels             │ │            │  │
 *   │   └─────────────────────┘ └────────────┘  │
 *   └────────────────────────────────────────────┘
 *
 * The hero dropped the category/license badges (they live in the
 * sidebar's Details block), and the CTAs moved up next to the
 * title on lg. On smaller viewports `flex-col` keeps the CTAs
 * stacked below the description.
 */
export const TemplateDetail = ({
  template,
  className,
}: TemplateDetailProps) => {
  const isCommunity = isCommunityTemplate(template)
  const installCommand = `deessejs init ${template.slug}`
  const sourceUrl = template.cloneUrl
  const installable =
    !("installable" in template) || template.installable !== false
  // Demo URL is derived from the template slug. Each template ships
  // its own preview deployment under {slug}.deessejs.com. The URL is
  // computed here (not stored on the contract) so the convention
  // stays implicit and adding a new template auto-exposes its demo.
  const demoUrl = isCommunity ? null : `https://${template.slug}.deessejs.com`

  return (
    <article className={cn("mx-auto flex max-w-4xl flex-col gap-8", className)}>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/templates">Templates</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{template.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="flex min-w-0 flex-col gap-3">
          {isCommunity ? (
            <Badge variant="secondary" className="w-fit">
              Community template
            </Badge>
          ) : null}
          <TemplateProBadge
            {...(template.access === undefined
              ? {}
              : { access: template.access })}
          />
          <h1 className="text-heading-56 tracking-tight">{template.name}</h1>
          <p className="max-w-3xl text-copy-18 text-muted-foreground">
            {template.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          {demoUrl ? (
            <Button asChild>
              <Link href={demoUrl} target="_blank" rel="noopener noreferrer">
                View demo
              </Link>
            </Button>
          ) : null}
          {sourceUrl ? (
            <Button variant="outline" asChild>
              <Link href={sourceUrl} target="_blank" rel="noopener noreferrer">
                View source
              </Link>
            </Button>
          ) : null}
        </div>
      </header>

      <TemplateHeroPreview template={template} />

      <Separator />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {installable ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-label-14 text-muted-foreground">About</h2>
              <p className="text-copy-16 text-foreground">
                {template.description}
              </p>
            </section>
          ) : (
            <section className="flex flex-col gap-3">
              <h2 className="text-label-14 text-muted-foreground">Install</h2>
              <p className="text-copy-14 text-muted-foreground">
                The first managed release has not been published yet.
              </p>
            </section>
          )}

          <TemplateReadme readme={template.readme} />

          <section className="flex flex-col gap-3">
            <h2 className="text-label-14 text-muted-foreground">Install</h2>
            <TemplateInstallAccessNote
              {...(template.access === undefined
                ? {}
                : { access: template.access })}
            />
            <Card className="flex items-center justify-between gap-3 p-4">
              <code className="text-copy-14-mono truncate text-foreground">
                {installCommand}
              </code>
              <CopyButton
                value={installCommand}
                ariaLabel="Copy install command"
              />
            </Card>
          </section>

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
                <span className="text-muted-foreground">
                  Managed release archive
                </span>
              )}
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-label-14 text-muted-foreground">Labels</h2>
            <TemplateLabels
              labels={template.labels}
              max={template.labels?.length ?? 0}
            />
          </section>

          {/* Submit-template CTA — same card pattern as the
              templates index page (clickable `<a>`, copy left + arrow
              right on sm+, hover state). The whole surface is the
              link target, not just the trailing label. */}
          {!isCommunity ? (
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
          ) : null}
        </div>

        <aside className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h3 className="text-label-13 font-semibold tracking-tight text-foreground">
              Quick start
            </h3>
            <code className="text-copy-14-mono rounded-md bg-muted px-3 py-2 break-all text-foreground">
              {installCommand}
            </code>
            <CopyButton
              value={installCommand}
              className="w-full"
              label="Copy install command"
            />
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="text-label-13 font-semibold tracking-tight text-foreground">
              Details
            </h3>
            <dl className="flex flex-col gap-3 text-copy-13">
              {isCommunity ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Publisher</dt>
                  <dd className="truncate text-foreground">
                    {template.organizationName}
                  </dd>
                </div>
              ) : null}
              {template.owner ? (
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
              ) : null}
              {template.repo && sourceUrl ? (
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
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">License</dt>
                <dd className="truncate text-foreground">{template.license}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="truncate text-foreground">
                  {template.category}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </article>
  )
}

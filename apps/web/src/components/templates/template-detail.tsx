import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"

import type { CatalogTemplate as Template } from "@/lib/templates/catalog"
import { isCommunityTemplate } from "@/lib/templates/catalog"
import { TemplateReadme } from "@/components/templates/template-readme"
import { TemplateProBadge } from "@/components/templates/template-pro-badge"
import { CopyButton } from "@/components/templates/copy-button"
import { TemplateLabels } from "@/components/templates/template-labels"

export type TemplateDetailProps = {
  template: Template
  className?: string
}

import {
  CommunityTemplateBadge, TemplateDemoButton, TemplateSourceButton,
  TemplateAboutSection, TemplateSourceSection, SubmitTemplateCta,
  PublisherDetail, OwnerDetail, RepoDetail, TemplateHeroPreview,
  TemplateInstallAccessNote,
} from "@/components/templates/template-detail-sections"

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
          <CommunityTemplateBadge isCommunity={isCommunity} />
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
          <TemplateDemoButton template={template} />
          <TemplateSourceButton sourceUrl={sourceUrl} />
        </div>
      </header>

      <TemplateHeroPreview template={template} />

      <Separator />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <TemplateAboutSection template={template} installable={installable} />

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

          <TemplateSourceSection sourceUrl={sourceUrl} />

          <section className="flex flex-col gap-3">
            <h2 className="text-label-14 text-muted-foreground">Labels</h2>
            <TemplateLabels
              labels={template.labels}
              max={template.labels?.length ?? 0}
            />
          </section>

          {/* The whole submission card links to the template form. */}
          <SubmitTemplateCta isCommunity={isCommunity} />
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
              <PublisherDetail template={template} />
              <OwnerDetail template={template} />
              <RepoDetail template={template} sourceUrl={sourceUrl} />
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

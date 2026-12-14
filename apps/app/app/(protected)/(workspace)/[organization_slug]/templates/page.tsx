import { Suspense } from "react"
import { orpc } from "@/lib/orpc"
import { OrganizationTemplateCreateButton } from "@/app/(protected)/(workspace)/[organization_slug]/templates/organization-template-interactions"
import { OrganizationTemplatesDescription } from "@/components/organizations/templates/organization-templates-description"
import { OrganizationTemplatesEmptyState } from "@/app/(protected)/(workspace)/[organization_slug]/templates/organization-templates-empty-state"
import { OrganizationTemplatesTable } from "@/app/(protected)/(workspace)/[organization_slug]/templates/organization-templates-table"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params
  let templates: Awaited<
    ReturnType<typeof orpc.organization.templates.list>
  >["templates"] = []
  let fetchError: string | null = null
  try {
    const result = await orpc.organization.templates.list({
      organizationSlug: organization_slug,
    })
    templates = result.templates
  } catch {
    fetchError = "We couldn't load this organization's templates. Try again."
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
          <OrganizationTemplatesDescription />
        </div>
        <Suspense fallback={null}>
          <OrganizationTemplateCreateButton />
        </Suspense>
      </header>

      <section aria-labelledby="organization-template-catalog-heading">
        <h2 id="organization-template-catalog-heading" className="sr-only">
          Private organization templates
        </h2>
        {fetchError ? (
          <p
            className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
            role="alert"
          >
            {fetchError}
          </p>
        ) : templates.length === 0 ? (
          <OrganizationTemplatesEmptyState />
        ) : (
          <OrganizationTemplatesTable templates={templates} />
        )}
      </section>
    </div>
  )
}

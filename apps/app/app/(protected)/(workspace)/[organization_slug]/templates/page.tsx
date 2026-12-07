import { orpc } from "@/lib/orpc"
import { OrganizationTemplatesPage } from "@/components/organizations/templates/organization-templates-page"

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
    <section aria-labelledby="organization-templates-heading">
      <OrganizationTemplatesPage
        templates={templates}
        fetchError={fetchError}
        heading={
          <h1
            id="organization-templates-heading"
            className="text-3xl font-bold tracking-tight"
          >
            Templates
          </h1>
        }
      />
    </section>
  )
}

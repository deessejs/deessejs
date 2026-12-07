import { orpc } from "@/lib/orpc"
import { BrowseTemplatesCatalog } from "@/components/organizations/catalogues/browse-templates-catalog"
import { CompassIcon } from "lucide-react"
import type {
  CommunityTemplateSummaryV1Type,
  TemplateSummaryV1Type,
} from "@workspace/contracts/v1"

type CatalogTemplate = TemplateSummaryV1Type | CommunityTemplateSummaryV1Type

export default async function Page() {
  let templates: CatalogTemplate[] = []
  let error: string | null = null
  try {
    const [platform, community] = await Promise.all([
      orpc.templates.list(undefined),
      orpc.templates.community.list(undefined),
    ])
    templates = [...platform.templates, ...community.templates]
  } catch {
    error =
      "Public templates could not be loaded. Refresh this page to try again."
  }
  return (
    <main className="space-y-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <CompassIcon aria-hidden className="size-4" />
          Public catalogue
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Browse templates
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Explore public starters from DeesseJS and the community. Paid
          templates are labeled Pro. CLI initialization requires an
          authenticated CLI session, an active organization, and an assigned Pro
          seat. Browsing remains public.
        </p>
      </header>
      <section aria-labelledby="public-templates-catalog-heading">
        <h2 id="public-templates-catalog-heading" className="sr-only">
          Public templates catalog
        </h2>
        <BrowseTemplatesCatalog templates={templates} error={error} />
      </section>
    </main>
  )
}

import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { MultiSelectSpecimen } from "@/components/design-system/multiselect-specimen"
import { SourceLink, SourceNote, SpecimenPanel } from "@/components/design-system/common"

function SyntheticTemplateCard({ hasPreview }: { hasPreview: boolean }) {
  return (
    <Card className="h-full rounded-sm">
      {hasPreview ? (
        <div
          role="img"
          aria-label="Illustrative template preview"
          className="aspect-video border-b border-border bg-muted p-5"
        >
          <div className="flex h-full flex-col gap-2 rounded-sm border border-border bg-card p-3">
            <span className="h-2 w-1/3 rounded-sm bg-muted-foreground/30" />
            <span className="h-2 w-2/3 rounded-sm bg-muted-foreground/20" />
            <span className="mt-auto h-8 rounded-sm border border-border bg-background" />
          </div>
        </div>
      ) : null}
      <CardHeader>
        <CardTitle>
          {hasPreview ? "Preview available" : "No preview image"}
        </CardTitle>
        <CardDescription>Synthetic catalogue item</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-copy-13 text-muted-foreground">
          Example description used to compare card height and information order.
        </p>
      </CardContent>
      <CardFooter className="mt-auto">
        <Button asChild variant="outline" size="sm">
          <Link href="/templates">View template</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

export function TemplateCataloguePatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Synthetic catalogue grid">
        <p className="text-copy-14 text-muted-foreground">
          The four fixture cards are intentionally bounded to a clear two-axis
          comparison. The current catalogue adapts to one, two or three columns
          and sizes each row consistently.
        </p>
        <div
          className="grid grid-cols-1 grid-rows-4 gap-3 md:grid-cols-2 md:grid-rows-2"
          data-testid="synthetic-template-grid"
        >
          <SyntheticTemplateCard hasPreview />
          <SyntheticTemplateCard hasPreview={false} />
          <SyntheticTemplateCard hasPreview />
          <SyntheticTemplateCard hasPreview={false} />
        </div>
        <SourceNote>
          Current grid source: <code>TemplateGrid</code> uses{" "}
          <code>auto-rows-fr</code> to align card heights, with its responsive
          columns documented in{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/blob/staging/apps/web/src/components/templates/template-grid.tsx">
            the current implementation
          </SourceLink>
          .
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Imageless detail acceptance target">
        <div
          data-testid="template-no-media-detail"
          className="grid gap-6 rounded-sm border border-border bg-background p-5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:p-6"
        >
          <div className="space-y-4">
            <p className="text-label-13 text-muted-foreground">
              Synthetic template
            </p>
            <h3 className="text-heading-24">
              A detail page without preview media
            </h3>
            <p className="max-w-2xl text-copy-14 text-muted-foreground">
              When no preview exists, the title and description use the
              available width. No empty frame or reserved media height remains.
            </p>
            <Button asChild variant="outline">
              <Link href="/templates">Browse templates</Link>
            </Button>
          </div>
          <dl className="space-y-3 border-t border-border pt-4 text-copy-13 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
            <div>
              <dt className="text-muted-foreground">Category</dt>
              <dd className="font-medium">Synthetic example</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Preview</dt>
              <dd className="font-medium">Not provided</dd>
            </div>
          </dl>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          Acceptance: inspect the full detail page at desktop and mobile widths.
          The synthetic target above omits the media region entirely.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Keyboard and focus">
        <p className="text-copy-14 text-muted-foreground">
          The current <code>TemplateHeroPreview</code> renders a bordered
          aspect-video wrapper even when the image is absent. That is a known
          gap against this acceptance target. This reference does not change the
          template catalogue or its detail flow.
        </p>
        <p className="text-copy-14 text-muted-foreground">
          See{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/pull/715">
            PR #715
          </SourceLink>{" "}
          and the live{" "}
          <SourceLink href="/templates">template catalogue</SourceLink> before
          proposing a product fix.
        </p>
      </SpecimenPanel>
    </div>
  )
}

export function ApplicationTypeMultiSelectPatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Interactive checkbox multi-select">
        <p className="text-copy-14 text-muted-foreground">
          This is the existing project inquiry selector. Try it empty, choose
          one or more options, and clear the selection.
        </p>
        <MultiSelectSpecimen />
        <SourceNote>
          The trigger summarizes selected labels. The open menu uses checkbox
          items so each choice has a visible selected state.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="States to review">
        <ul className="list-inside list-disc space-y-2 text-copy-14 text-muted-foreground">
          <li>Closed with zero selections and its validation message.</li>
          <li>Open with the highlighted keyboard item and checked choices.</li>
          <li>One and several selected values summarized in the trigger.</li>
          <li>
            Disabled or invalid states where the containing form requires them.
          </li>
        </ul>
        <p className="text-copy-14 text-muted-foreground">
          Use Space or Enter to open, then Escape to close and return focus to
          the trigger. Verify arrow-key movement between choices in the owning
          flow before proposing a change. Check the same flow at mobile width.
        </p>
        <SourceNote>
          Compare the control against the{" "}
          <SourceLink href="/design-system/foundations/spacing-and-layout">
            spacing foundation
          </SourceLink>{" "}
          and{" "}
          <SourceLink href="/design-system/foundations/borders-and-surfaces">
            border and surface foundation
          </SourceLink>
          . These pages document the same spacing rhythm and semantic surfaces
          used here.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Source boundary">
        <p className="text-copy-14 text-muted-foreground">
          The selector reuses the actual project inquiry control. This visual
          reference adds no form submission, API call, registry lookup or
          persistence behavior.
        </p>
      </SpecimenPanel>
    </div>
  )
}

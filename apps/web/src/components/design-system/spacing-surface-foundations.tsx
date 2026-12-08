import { SpecimenPanel, SourceLink, SourceNote } from "./common"

const DESIGN_SOURCE =
  "https://github.com/deessejs/deessejs/blob/staging/DESIGN.md"

const spacingSteps = [4, 8, 12, 16, 24, 32, 40, 64, 96] as const

export function SpacingFoundation() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Spacing scale" kind="Rule">
        <ul className="space-y-2">
          {spacingSteps.map((step) => (
            <li
              key={step}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-copy-13"
            >
              <span className="font-mono text-muted-foreground">{step}px</span>
              <span
                className="block h-2 rounded-sm bg-primary"
                style={{ width: `${Math.min(step, 96)}px` }}
              />
              <span className="font-mono text-muted-foreground">
                {step / 4}u
              </span>
            </li>
          ))}
        </ul>
        <p className="text-copy-14 text-muted-foreground">
          The documented rhythm is 8px inside a group, 16px between groups, then
          32–40px between sections.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Responsive catalogue grid" kind="Shipped example">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {["First result", "Second result", "Third result"].map(
            (title, index) => (
              <div
                key={title}
                className="flex min-h-28 flex-col justify-between rounded-sm border border-border bg-background p-4"
              >
                <span className="text-label-14 font-medium">{title}</span>
                <span className="text-copy-13 text-muted-foreground">
                  Synthetic item {index + 1}
                </span>
              </div>
            )
          )}
        </div>
        <SourceNote>
          The web template grid uses one column on mobile, two at{" "}
          <code>md</code>, and three at <code>lg</code>, with equal-height rows.
          This specimen is a bounded teaching example; inspect the route’s
          current CSS before changing breakpoints.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Review at the route width" kind="Rule">
        <p className="text-copy-14 text-muted-foreground">
          Compare the same content at desktop and mobile widths. Check for
          clipped controls, uneven rows, overflow, and unused space before
          changing a product journey.
        </p>
        <p className="text-copy-14 text-muted-foreground">
          The spacing scale, 1200px container guidance and listed breakpoints
          are recorded in{" "}
          <SourceLink href={`${DESIGN_SOURCE}#26-geometry`}>
            DESIGN.md
          </SourceLink>
          .
        </p>
      </SpecimenPanel>
    </div>
  )
}

export function SurfacesFoundation() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Surface roles" kind="Shipped example">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-sm border border-border bg-background p-4">
            <p className="text-label-14 font-medium">Page</p>
            <p className="text-copy-13 text-muted-foreground">
              background / foreground
            </p>
          </div>
          <div className="rounded-sm border border-border bg-card p-4">
            <p className="text-label-14 font-medium">Card</p>
            <p className="text-copy-13 text-muted-foreground">
              card / card-foreground
            </p>
          </div>
          <div className="rounded-sm border border-border bg-muted p-4">
            <p className="text-label-14 font-medium">Muted group</p>
            <p className="text-copy-13 text-muted-foreground">
              muted / muted-foreground
            </p>
          </div>
          <div className="rounded-sm border border-border bg-popover p-4 shadow-sm">
            <p className="text-label-14 font-medium">Floating surface</p>
            <p className="text-copy-13 text-muted-foreground">
              popover / popover-foreground
            </p>
          </div>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          Tonal surfaces and borders establish hierarchy first. Shadows are
          reserved for raised cards, popovers and dialogs.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Radius source mismatch" kind="Rule">
        <div className="rounded-sm border border-border bg-muted/50 p-4 text-copy-14 text-muted-foreground">
          <p>
            <code>DESIGN.md</code> lists a 12px base radius. The current shared
            stylesheet defines <code>--radius: 0.625rem</code>, or 10px. This
            page preserves the shipped token and does not change it.
          </p>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          Resolve this documentation drift before changing a shared token. Read{" "}
          <SourceLink href={`${DESIGN_SOURCE}#26-geometry`}>
            DESIGN.md geometry
          </SourceLink>{" "}
          and{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/blob/staging/packages/ui/src/styles/globals.css">
            the current stylesheet
          </SourceLink>{" "}
          together.
        </p>
      </SpecimenPanel>
      <SpecimenPanel
        title="Nested border restraint"
        kind="Illustrative variation"
      >
        <div className="rounded-md border border-border bg-background p-4">
          <div className="rounded-sm border border-border bg-card p-4">
            <p className="text-label-14 font-medium">One nested surface</p>
            <p className="mt-1 text-copy-13 text-muted-foreground">
              Use the second border only when the content boundary needs to be
              explicit.
            </p>
          </div>
        </div>
      </SpecimenPanel>
    </div>
  )
}

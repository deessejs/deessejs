import { SpecimenPanel, SourceLink, SourceNote } from "./common"

const DESIGN_SOURCE =
  "https://github.com/deessejs/deessejs/blob/staging/DESIGN.md"

const tokenRoles = [
  {
    token: "background / foreground",
    classes: "bg-background text-foreground",
  },
  { token: "card / card foreground", classes: "bg-card text-card-foreground" },
  {
    token: "muted / muted foreground",
    classes: "bg-muted text-muted-foreground",
  },
  {
    token: "primary / primary foreground",
    classes: "bg-primary text-primary-foreground",
  },
  {
    token: "destructive / destructive foreground",
    classes: "bg-destructive text-destructive-foreground",
  },
] as const

function TokenSwatches({ theme }: { theme: "Light" | "Dark" }) {
  return (
    <div
      className={`space-y-3 rounded-md border border-border p-4 ${theme === "Dark" ? "dark bg-background text-foreground" : "bg-background text-foreground"}`}
    >
      <h3 className="text-label-14 font-medium">{theme} theme</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {tokenRoles.map((item) => (
          <li
            key={item.token}
            className={`flex min-h-16 items-end rounded-sm border border-border p-3 text-copy-13 ${item.classes}`}
          >
            <code className="rounded bg-background/80 px-1.5 py-1 text-label-12 text-foreground">
              {item.token}
            </code>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ColorFoundation() {
  return (
    <div className="space-y-6">
      <SpecimenPanel
        title="Semantic roles across themes"
        kind="Shipped example"
      >
        <p className="text-copy-14 text-muted-foreground">
          Each swatch reads its value from the shared CSS variables. The light
          and dark specimens use the same token names.
        </p>
        <div className="grid gap-4 xl:grid-cols-2">
          <TokenSwatches theme="Light" />
          <TokenSwatches theme="Dark" />
        </div>
        <SourceNote>
          Source values live in <code>packages/ui/src/styles/globals.css</code>.
          See the normative color and contrast rules in{" "}
          <SourceLink href={`${DESIGN_SOURCE}#22-color-tokens`}>
            DESIGN.md
          </SourceLink>
          .
        </SourceNote>
      </SpecimenPanel>

      <SpecimenPanel title="Contrast review" kind="Rule">
        <ul className="grid gap-3 text-copy-14 text-muted-foreground sm:grid-cols-3">
          <li className="rounded-sm border border-border p-3">
            <strong className="text-foreground">Body text</strong>
            <br />
            WCAG AA: at least 4.5:1
          </li>
          <li className="rounded-sm border border-border p-3">
            <strong className="text-foreground">Large text</strong>
            <br />
            WCAG AA: at least 3:1
          </li>
          <li className="rounded-sm border border-border p-3">
            <strong className="text-foreground">Controls and graphics</strong>
            <br />
            WCAG AA: at least 3:1
          </li>
        </ul>
        <p className="text-copy-14 text-muted-foreground">
          Measure the actual foreground and background pair in both themes. An
          OKLCH lightness value is not a contrast result.
        </p>
      </SpecimenPanel>

      <SpecimenPanel
        title="Focus and error color"
        kind="Illustrative variation"
      >
        <div className="flex flex-wrap gap-3">
          <span className="rounded-sm border border-border bg-background px-3 py-2 text-copy-14 text-foreground">
            Default surface
          </span>
          <span className="rounded-sm border border-ring bg-background px-3 py-2 text-copy-14 text-foreground ring-2 ring-ring/30">
            Focus color sample
          </span>
          <span className="rounded-sm border border-destructive bg-destructive/10 px-3 py-2 text-copy-14 text-destructive">
            Invalid state
          </span>
        </div>
        <SourceNote>
          <code>DESIGN.md</code> specifies a two-layer focus shadow. Current
          shared controls use their component focus styles. Treat the written
          rule as normative and the rendered control as shipped evidence; review
          both before proposing a flow change.
        </SourceNote>
      </SpecimenPanel>
    </div>
  )
}

export function TypographyFoundation() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Type roles" kind="Rule">
        <div className="space-y-6">
          <div className="space-y-2 border-b border-border pb-5">
            <p className="text-label-12 text-muted-foreground">Heading</p>
            <p className="text-heading-40">Build a clear hierarchy</p>
          </div>
          <div className="space-y-2 border-b border-border pb-5">
            <p className="text-label-12 text-muted-foreground">Label</p>
            <p className="text-label-16 font-medium">Workspace activity</p>
          </div>
          <div className="space-y-2 border-b border-border pb-5">
            <p className="text-label-12 text-muted-foreground">Copy</p>
            <p className="max-w-2xl text-copy-16 text-muted-foreground">
              Use a longer sentence to check how the reading rhythm holds when
              an explanation wraps across lines at a narrow width.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-label-12 text-muted-foreground">
              Code and tabular figures
            </p>
            <p className="font-mono text-label-14">
              GET /api/v1/templates · 2048 ms · 128 rows
            </p>
          </div>
        </div>
        <SourceNote>
          Use shared role classes for size, weight and line-height. The deployed
          font stack belongs to the existing app shell; this page does not
          introduce a font choice.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Role inventory" kind="Shipped example">
        <ul className="grid gap-3 text-copy-14 text-muted-foreground sm:grid-cols-2">
          <li>
            <code>text-heading-*</code> for page and section titles
          </li>
          <li>
            <code>text-label-*</code> for short, scannable labels
          </li>
          <li>
            <code>text-copy-*</code> for multi-line content
          </li>
          <li>
            <code>text-button-*</code> for button labels
          </li>
        </ul>
        <p className="text-copy-14 text-muted-foreground">
          The shared type scale and usage notes are in{" "}
          <SourceLink href={`${DESIGN_SOURCE}#25-typography`}>
            DESIGN.md
          </SourceLink>
          .
        </p>
      </SpecimenPanel>
    </div>
  )
}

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

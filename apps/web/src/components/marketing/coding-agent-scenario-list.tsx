import type { Scenario } from "@/components/marketing/coding-agents-demo-data"

export function CodingAgentScenarioList({ scenarios, activeIndex, progress, onSelect }: {
  scenarios: ReadonlyArray<Scenario>
  activeIndex: number
  progress: number
  onSelect: (index: number) => void
}) {
  return (
      <div className="flex flex-col gap-5 p-6 lg:p-10">
        <div className="flex flex-col gap-3">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Coding agents
          </p>
          <h2 className="text-heading-32 font-medium tracking-tight text-balance lg:text-heading-40">
            Works with any coding agent.
          </h2>
          <p className="text-copy-16 leading-7 text-balance text-muted-foreground [&:not(:first-child)]:mt-0">
            Every template ships with the contracts your coding agent reads,
            typed at every boundary, AGENTS.md at the monorepo root, an MCP
            manifest for the tools. Pick the CLI; the contracts stay the same.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Coding agent scenarios"
          aria-orientation="vertical"
          className="flex flex-col gap-3"
        >
          {scenarios.map((item, index) => {
            const isActive = index === activeIndex
            // The cycle loops 1 -> 2 -> 3 -> 1 -> ... continuously, so
            // only the active rectangle fills; the others stay empty
            // while they wait for their next pass.
            const fill = isActive ? progress : 0

            return (
              <div
                key={item.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(index)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    onSelect(index)
                  }
                }}
                tabIndex={0}
                className="relative flex cursor-pointer items-stretch gap-4 overflow-hidden rounded-lg p-4 text-left transition-colors hover:bg-accent/30 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={isActive ? fill : 0}
                  aria-hidden={!isActive}
                  className="block w-1 self-stretch overflow-hidden rounded-full bg-border"
                >
                  <span
                    className="block h-full origin-top bg-foreground transition-transform duration-75 ease-linear"
                    style={{ transform: `scaleY(${fill})` }}
                  />
                </span>
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-heading-20 font-medium tracking-tight text-foreground">
                    {item.title}
                  </span>
                  <p className="text-copy-14 leading-6 text-muted-foreground">
                    {item.summary}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
  )
}

const MODELS = [
  {
    name: "Focused sprint",
    duration: "A defined project",
    audience: "Teams with a clear goal and a near-term delivery date.",
    scope:
      "Ship a focused product slice, adapt a DeesseJS foundation, or integrate a new capability into your existing stack.",
    result: "A reviewed, deployable codebase and a clear handover.",
  },
  {
    name: "Custom build",
    duration: "Scoped to the work",
    audience: "Teams building a new product or solving complex domain needs.",
    scope:
      "Design and build mobile applications, SaaS products, APIs, packages, SDKs, or MCP integrations around your requirements.",
    result: "Working software integrated with your systems and team.",
  },
  {
    name: "Embedded engineering",
    duration: "Ongoing collaboration",
    audience: "Product teams that need additional senior engineering capacity.",
    scope:
      "Pair with your engineers on architecture, implementation, reviews, and delivery planning.",
    result: "A stronger team with knowledge retained in your repository.",
  },
]

export function EngagementModels() {
  return (
    <section
      className="border-b border-border p-6 lg:p-10"
      aria-labelledby="enterprise-engagement-title"
    >
      <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
        Engagements
      </p>
      <h2
        id="enterprise-engagement-title"
        className="mt-2 text-heading-32 tracking-tight lg:text-heading-40"
      >
        Choose a way to work together.
      </h2>
      <ul className="mt-6 grid gap-px border border-border bg-border md:grid-cols-3">
        {MODELS.map((model) => (
          <li
            key={model.name}
            className="flex flex-col gap-3 bg-background p-5 lg:p-7"
          >
            <p className="text-label-13 font-medium">{model.name}</p>
            <p className="font-mono text-copy-13 text-muted-foreground">
              {model.duration}
            </p>
            <p className="text-copy-14 text-foreground">{model.audience}</p>
            <p className="text-copy-14 leading-7 text-muted-foreground">
              {model.scope}
            </p>
            <p className="text-copy-14 font-medium">{model.result}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

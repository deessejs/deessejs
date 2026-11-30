const STANDARDS = [
  [
    "Typed boundaries",
    "Validate inputs and define clear contracts between services and clients.",
  ],
  [
    "Reviewable changes",
    "Keep work in your repository with changes your team can inspect and own.",
  ],
  [
    "Automated checks",
    "Use focused tests and CI checks to catch regressions before delivery.",
  ],
  [
    "Managed schema changes",
    "Track database changes through reviewed migrations.",
  ],
  [
    "Operational visibility",
    "Plan logging and error reporting around the needs of your runtime.",
  ],
  [
    "Useful handover",
    "Document setup, decisions, and maintenance where your team works.",
  ],
] as const

export function EngineeringStandards() {
  return (
    <section
      className="border-b border-border p-6 lg:p-10"
      aria-labelledby="enterprise-standards-title"
    >
      <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
        Engineering standards
      </p>
      <h2
        id="enterprise-standards-title"
        className="mt-2 text-heading-32 tracking-tight lg:text-heading-40"
      >
        Work your team can maintain.
      </h2>
      <ul className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {STANDARDS.map(([title, detail]) => (
          <li key={title} className="bg-background p-5">
            <h3 className="text-label-13 font-semibold">{title}</h3>
            <p className="mt-2 text-copy-14 leading-7 text-muted-foreground">
              {detail}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

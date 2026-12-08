import Link from "next/link"
import type { ReactNode } from "react"

export type EvidenceKind = "Rule" | "Shipped example" | "Illustrative variation"

export function EvidenceLabel({ kind }: { kind: EvidenceKind }) {
  return (
    <span className="inline-flex w-fit items-center rounded-sm border border-border px-2 py-1 text-label-12 font-medium text-muted-foreground">
      {kind}
    </span>
  )
}

export function SpecimenPanel({
  title,
  kind,
  children,
  className = "",
}: {
  title: string
  kind: EvidenceKind
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`space-y-5 rounded-md border border-border bg-card p-5 sm:p-6 ${className}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-heading-20 tracking-tight">{title}</h2>
        <EvidenceLabel kind={kind} />
      </header>
      {children}
    </section>
  )
}

export function SourceNote({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-border pl-4 text-copy-14 text-muted-foreground [&:not(:first-child)]:mt-0">
      {children}
    </p>
  )
}

export function SourceLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      {children}
    </Link>
  )
}

export function DetailList({
  items,
}: {
  items: ReadonlyArray<{ title: string; detail: string }>
}) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.title} className="space-y-1">
          <dt className="text-label-14 font-medium">{item.title}</dt>
          <dd className="text-copy-14 text-muted-foreground">{item.detail}</dd>
        </div>
      ))}
    </dl>
  )
}

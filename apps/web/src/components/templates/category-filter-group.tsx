import Link from "next/link"

import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

type FilterEntry = { slug: string; label: string }

const buildHref = (
  current: ReadonlyArray<string>,
  target: string | null,
  paramKey: "type" | "framework",
  otherKey: "type" | "framework",
  otherValues: ReadonlyArray<string>,
): string => {
  const params = new URLSearchParams()
  for (const value of otherValues) params.append(otherKey, value)
  if (target === null) {
    return params.toString().length === 0
      ? "/templates"
      : `/templates?${params.toString()}`
  }
  const selected = new Set(current)
  if (selected.has(target)) selected.delete(target)
  else selected.add(target)
  for (const value of selected) params.append(paramKey, value)
  return params.toString().length === 0
    ? "/templates"
    : `/templates?${params.toString()}`
}

export function CategoryFilterGroup({
  title,
  entries,
  activeValues,
  otherActiveValues,
  paramKey,
  otherKey,
  countFor,
  "data-testid": dataTestId,
}: {
  title: string
  entries: ReadonlyArray<FilterEntry>
  activeValues: ReadonlyArray<string>
  otherActiveValues: ReadonlyArray<string>
  paramKey: "type" | "framework"
  otherKey: "type" | "framework"
  countFor: (slug: string) => number
  "data-testid"?: string
}) {
  const activeSet = new Set(activeValues)
  return (
    <div data-testid={dataTestId}>
      <h3 className="mb-3 text-label-13 font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <ul className="flex flex-col gap-1">
        {entries.map((entry) => {
          const isActive = activeSet.has(entry.slug)
          const href = buildHref(
            activeValues,
            entry.slug,
            paramKey,
            otherKey,
            otherActiveValues,
          )
          return (
            <li key={entry.slug}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-md px-3 py-1.5 text-left text-label-13 transition-colors hover:bg-accent hover:text-foreground",
                  isActive
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Input
                    type="checkbox"
                    readOnly
                    checked={isActive}
                    tabIndex={-1}
                    aria-hidden
                    className="pointer-events-none size-3.5 shrink-0 rounded-sm border-border accent-foreground"
                  />
                  {entry.label}
                </span>
                <span className="text-copy-13 text-muted-foreground/70">
                  {countFor(entry.slug)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

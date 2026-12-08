import type { ReactNode } from "react"

export function PaneHeader({
  title,
  actions,
}: {
  title: string
  actions?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
      <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
        {title}
      </p>
      {actions ? (
        <div className="flex items-center gap-0.5">{actions}</div>
      ) : null}
    </div>
  )
}

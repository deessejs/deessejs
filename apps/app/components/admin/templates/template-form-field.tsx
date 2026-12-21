import type { ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"

export function Field({
  label,
  controlId,
  hint,
  error,
  children,
}: {
  label: string
  controlId?: string
  hint?: string
  error?: string | undefined
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={controlId}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

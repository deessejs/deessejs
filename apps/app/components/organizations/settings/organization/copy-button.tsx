"use client"

import { toast } from "sonner"
import { CopyIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"

export function CopyButton({
  value,
  label,
}: {
  value: () => string
  label: string
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value())
          toast.success(`${label} copied`)
        } catch {
          toast.error(`Could not copy ${label.toLowerCase()}`)
        }
      }}
    >
      <CopyIcon className="size-4" aria-hidden />
    </Button>
  )
}

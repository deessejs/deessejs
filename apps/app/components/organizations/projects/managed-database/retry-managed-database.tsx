"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"

export function RetryManagedDatabase({
  onRetry,
}: {
  onRetry: () => Promise<void>
}) {
  const [retrying, setRetrying] = useState(false)
  const [failed, setFailed] = useState(false)

  async function retry() {
    setRetrying(true)
    setFailed(false)
    try {
      await onRetry()
    } catch {
      setFailed(true)
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div className="grid gap-1">
      <Button
        variant="outline"
        disabled={retrying}
        onClick={() => void retry()}
      >
        {retrying ? "Resuming…" : "Retry provisioning"}
      </Button>
      {failed ? (
        <p role="alert" className="text-xs text-destructive">
          Provisioning is still incomplete. Retry keeps the saved Neon project.
          If it remains blocked, contact support from this database page and do
          not create a replacement.
        </p>
      ) : null}
    </div>
  )
}

"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"
import { client } from "@/lib/client"
import { useProject } from "@/hooks/workspace/use-project"
import { managedDatabaseListQueryOptions } from "@/lib/managed-databases-query"

export function RetryManagedDatabase({ databaseId }: { databaseId: string }) {
  const { projectId } = useProject()
  const queryClient = useQueryClient()
  const [retrying, setRetrying] = useState(false)
  const [failed, setFailed] = useState(false)
  const listOptions = managedDatabaseListQueryOptions(projectId)

  async function retry() {
    setRetrying(true)
    setFailed(false)
    try {
      await client.rpc.managedDatabases.retry({ projectId, databaseId })
      await queryClient.invalidateQueries({ queryKey: listOptions.queryKey })
    } catch {
      setFailed(true)
      await queryClient.invalidateQueries({ queryKey: listOptions.queryKey })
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

"use client"

import type {
  useManagedDatabasesFlag,
  useUpdateManagedDatabasesFlag,
} from "@/hooks/admin/use-feature-flag"
import { Button } from "@workspace/ui/components/button"

export function ManagedDatabasesFlagControl({
  flag,
  update,
}: {
  flag: ReturnType<typeof useManagedDatabasesFlag>
  update: ReturnType<typeof useUpdateManagedDatabasesFlag>
}) {
  return (
    <>
      {flag.isPending ? <p>Loading current state…</p> : null}
      {flag.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Flag state is unavailable. Try again after checking the server
          environment.
        </p>
      ) : null}
      {flag.data ? (
        <>
          <p>
            Environment:{" "}
            <span className="font-medium">{flag.data.environment}</span>
          </p>
          <p>
            Current access:{" "}
            <span className="font-medium">
              {flag.data.enabled ? "open to users" : "admins only"}
            </span>
          </p>
          <Button
            type="button"
            disabled={update.isPending}
            onClick={() => update.mutate(!flag.data?.enabled)}
          >
            {flag.data.enabled ? "Make admins only" : "Open to users"}
          </Button>
          {update.isError ? (
            <p role="alert" className="text-sm text-destructive">
              The flag could not be changed. The saved state is unchanged.
            </p>
          ) : null}
        </>
      ) : null}
    </>
  )
}

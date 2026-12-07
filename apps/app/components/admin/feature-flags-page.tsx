"use client"

import { useManagedDatabasesFlag, useUpdateManagedDatabasesFlag } from "@/hooks/admin/use-feature-flag"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import type { ReactNode } from "react"

export function FeatureFlagsPage({ heading }: { heading: ReactNode }) {
  const flag = useManagedDatabasesFlag()
  const update = useUpdateManagedDatabasesFlag()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {heading}
      <Card>
        <CardHeader>
          <CardTitle>Managed databases pilot</CardTitle>
          <CardDescription>
            This controls eligibility for the isolated demo only. Neon gating is not live.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          {flag.isPending ? <p>Loading current state…</p> : null}
          {flag.isError ? (
            <p role="alert" className="text-sm text-destructive">
              Flag state is unavailable. Try again after checking the server environment.
            </p>
          ) : null}
          {flag.data ? (
            <>
              <p>
                Environment: <span className="font-medium">{flag.data.environment}</span>
              </p>
              <p>
                Current access: <span className="font-medium">{flag.data.enabled ? "open to users" : "admins only"}</span>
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
        </CardContent>
      </Card>
    </div>
  )
}

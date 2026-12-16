"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export type ConnectionUris = {
  runtime: string
  migration: string
}

export function ConnectionSection({
  ready,
  onReveal,
}: {
  ready: boolean
  onReveal: () => Promise<ConnectionUris>
}) {
  const [connections, setConnections] = useState<ConnectionUris | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [revealError, setRevealError] = useState(false)

  async function revealConnection() {
    setRevealing(true)
    setRevealError(false)
    try {
      setConnections(await onReveal())
    } catch {
      setRevealError(true)
    } finally {
      setRevealing(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connection</CardTitle>
        <CardDescription>
          Use DATABASE_URL for runtime connections and DATABASE_URL_UNPOOLED for
          migrations.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {connections ? (
          <>
            {(
              [
                ["DATABASE_URL", connections.runtime],
                ["DATABASE_URL_UNPOOLED", connections.migration],
              ] as const
            ).map(([name, value]) => (
              <div key={name} className="grid gap-2">
                <strong>{name}</strong>
                {value ? (
                  <>
                    <div
                      className="rounded-md border bg-muted p-3 font-mono text-xs break-all"
                      aria-label={`${name} connection URI`}
                    >
                      {value}
                    </div>
                    <Button
                      onClick={() => void navigator.clipboard.writeText(value)}
                    >
                      Copy {name}
                    </Button>
                  </>
                ) : (
                  <p>
                    Direct migration connection is unavailable. Reveal again
                    after the database finishes provisioning.
                  </p>
                )}
              </div>
            ))}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setConnections(null)}>
                Hide
              </Button>
            </div>
          </>
        ) : (
          <Button
            onClick={() => void revealConnection()}
            disabled={revealing || !ready}
          >
            {revealing ? "Loading connection…" : "Reveal connection string"}
          </Button>
        )}
        {revealError ? (
          <p role="alert" className="text-sm text-destructive">
            The connection string could not be revealed.
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Revealing the URI is audited. It is held only in this page’s temporary
          memory and is cleared when hidden or when you leave.
        </p>
      </CardContent>
    </Card>
  )
}

"use client"

import Link from "next/link"
import { useState } from "react"
import { useForm } from "@tanstack/react-form"
import { z } from "zod"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { RetryManagedDatabase } from "@/components/organizations/projects/managed-database/retry-managed-database.tsx"

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .regex(/^[A-Za-z0-9][A-Za-z0-9 _-]*$/),
  environment: z.enum(["development", "staging", "production"]),
})

type FormValues = z.infer<typeof schema>
const defaults: FormValues = { name: "Main", environment: "development" }

export type ManagedDatabaseListEntry = {
  id: string
  name: string
  environment: string
  regionId: string
  status: string
}

export function ManagedDatabasesScreen({
  databasesBasePath,
  databases,
  loading,
  failed,
  onCreate,
  onRetry,
}: {
  databasesBasePath: string
  databases: ManagedDatabaseListEntry[]
  loading: boolean
  failed: boolean
  onCreate: (input: FormValues & { idempotencyKey: string }) => Promise<void>
  onRetry: (databaseId: string) => Promise<void>
}) {
  const [idempotencyKey, setIdempotencyKey] = useState("")
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm({
    defaultValues: defaults,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const requestKey = idempotencyKey || crypto.randomUUID()
      setIdempotencyKey(requestKey)
      setFailure(null)
      try {
        await onCreate({ ...value, idempotencyKey: requestKey })
        setIdempotencyKey("")
        form.reset()
      } catch (error) {
        setFailure(
          error instanceof Error
            ? error.message
            : "Database provisioning failed. Check operation status before retrying."
        )
      }
    },
  })
  const href = (databaseId: string) => `${databasesBasePath}/${databaseId}`

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Project databases</p>
          <h1 className="text-3xl font-semibold tracking-tight">Databases</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Create a managed PostgreSQL database for this project. Your project
            keeps ownership of schema changes and migrations.
          </p>
        </div>
      </header>
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading databases…
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          Databases could not be loaded. Try again.
        </p>
      ) : null}
      {databases.map((database) => (
        <Card key={database.id}>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>{database.name}</CardTitle>
              <CardDescription>
                {database.environment} · {database.regionId}
              </CardDescription>
            </div>
            <Badge
              variant={database.status === "ready" ? "secondary" : "outline"}
            >
              {database.status.replaceAll("_", " ")}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href={href(database.id)}>Open database</Link>
              </Button>
              {database.status === "needs_reconciliation" ? (
                <RetryManagedDatabase onRetry={() => onRetry(database.id)} />
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}
      <Card>
        <CardHeader>
          <CardTitle>Create a database</CardTitle>
          <CardDescription>
            Provisioning creates a separate Neon project for this database and
            may use provider resources.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid max-w-xl gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void form.handleSubmit()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="database-name">Database name</Label>
              <form.Field name="name">
                {(field) => (
                  <Input
                    id="database-name"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    maxLength={48}
                    required
                  />
                )}
              </form.Field>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="database-environment">Environment</Label>
              <form.Field name="environment">
                {(field) => (
                  <Select
                    value={field.state.value}
                    onValueChange={(value) =>
                      field.handleChange(value as typeof defaults.environment)
                    }
                  >
                    <SelectTrigger id="database-environment" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="development">Development</SelectItem>
                      <SelectItem value="staging">Staging</SelectItem>
                      <SelectItem value="production">Production</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </form.Field>
            </div>
            {failure ? (
              <p role="alert" className="text-sm text-destructive">
                {failure}
              </p>
            ) : null}
            <Button type="submit" disabled={form.state.isSubmitting}>
              {form.state.isSubmitting ? "Provisioning…" : "Create database"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

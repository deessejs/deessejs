"use client"

import Link from "next/link"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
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
import { workspaceProjectDatabasesPath } from "@/lib/workspace-paths"

type DatabaseItem = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["list"]>
>["databases"][number]

export function ManagedDatabasesPage({
  projectId,
  organizationSlug,
}: {
  projectId: string
  organizationSlug: string
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState("Main")
  const [environment, setEnvironment] = useState("development")
  const [idempotencyKey, setIdempotencyKey] = useState("")
  const databases = useQuery({
    queryKey: ["managed-databases", projectId],
    queryFn: () => client.rpc.managedDatabases.list({ projectId }),
  })
  const create = useMutation({
    mutationFn: async () => {
      const requestKey = idempotencyKey || crypto.randomUUID()
      setIdempotencyKey(requestKey)
      return client.rpc.managedDatabases.create({
        projectId,
        name,
        environment: environment as "development" | "staging" | "production",
        idempotencyKey: requestKey,
      })
    },
    onSuccess: async () => {
      setIdempotencyKey("")
      await queryClient.invalidateQueries({
        queryKey: ["managed-databases", projectId],
      })
    },
  })
  const href = (databaseId: string) =>
    `${workspaceProjectDatabasesPath(organizationSlug, projectId)}/${databaseId}`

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
      {databases.isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading databases…
        </p>
      ) : null}
      {databases.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Databases could not be loaded. Try again.
        </p>
      ) : null}
      {databases.data?.databases.map((database: DatabaseItem) => (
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
            <Button asChild variant="outline">
              <Link href={href(database.id)}>Open database</Link>
            </Button>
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
              create.mutate()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="database-name">Database name</Label>
              <Input
                id="database-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={48}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="database-environment">Environment</Label>
              <select
                id="database-environment"
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                value={environment}
                onChange={(event) => setEnvironment(event.target.value)}
              >
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>
            {create.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {create.error instanceof Error
                  ? create.error.message
                  : "Database provisioning failed. Check operation status before retrying."}
              </p>
            ) : null}
            <Button type="submit" disabled={create.isPending || !name.trim()}>
              {create.isPending ? "Provisioning…" : "Create database"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import { useMemo, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import type {
  VercelProjectEnvironmentScopeV1,
  VercelProjectEnvironmentVariableV1,
} from "@workspace/contracts/v1"
import { ProjectEnvironmentVariableCreateForm } from "@/components/organizations/projects/project-environment-variable-create-form"
import { ProjectEnvironmentVariableDialogs } from "@/components/organizations/projects/project-environment-variable-dialogs"
import { ProjectEnvironmentVariableList } from "@/components/organizations/projects/project-environment-variable-list"

type NewVariable = { key: string; value: string; type: "secret" | "config" }

export function ProjectEnvironmentVariables({
  scope,
  variables,
  canManage,
  pending,
  loading,
  error,
  onScopeChange,
  onCreate,
  onReplace,
  onDelete,
}: {
  scope: VercelProjectEnvironmentScopeV1
  variables: VercelProjectEnvironmentVariableV1[]
  canManage: boolean
  pending: boolean
  loading: boolean
  error: string | null
  onScopeChange: (scope: VercelProjectEnvironmentScopeV1) => void
  onCreate: (input: NewVariable) => Promise<void>
  onReplace: (input: { id: string; value: string }) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [editing, setEditing] =
    useState<VercelProjectEnvironmentVariableV1 | null>(null)
  const [deleting, setDeleting] =
    useState<VercelProjectEnvironmentVariableV1 | null>(null)
  const [filter, setFilter] = useState("")
  const visibleVariables = useMemo(() => {
    const query = filter.trim().toLowerCase()
    return query
      ? variables.filter((variable) =>
          variable.key.toLowerCase().includes(query)
        )
      : variables
  }, [filter, variables])

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle>Variables</CardTitle>
            <CardDescription>
              {variables.length}{" "}
              {variables.length === 1 ? "variable" : "variables"} · Changes
              apply to the next deployment
            </CardDescription>
          </div>
          {canManage ? (
            <ProjectEnvironmentVariableCreateForm
              scope={scope}
              pending={pending}
              onCreate={onCreate}
            />
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" aria-label="Environment scope">
            {(["preview", "production"] as const).map((target) => (
              <Button
                key={target}
                type="button"
                size="sm"
                variant={scope === target ? "default" : "outline"}
                aria-pressed={scope === target}
                onClick={() => onScopeChange(target)}
              >
                {target === "preview" ? "Preview" : "Production"}
              </Button>
            ))}
          </div>
          <Input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.currentTarget.value)}
            placeholder="Filter by key"
            aria-label="Filter environment variables by key"
            className="w-full sm:max-w-xs"
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {loading ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading {scope} variables…
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {!loading && !error ? (
          <ProjectEnvironmentVariableList
            scope={scope}
            variables={visibleVariables}
            totalCount={variables.length}
            canManage={canManage}
            pending={pending}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        ) : null}
        {!canManage ? (
          <p className="text-sm text-muted-foreground">
            Only organization owners and admins can change project variables.
          </p>
        ) : null}
      </CardContent>
      <ProjectEnvironmentVariableDialogs
        scope={scope}
        editing={editing}
        deleting={deleting}
        pending={pending}
        onEditOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onDeleteOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        onReplace={onReplace}
        onDelete={onDelete}
      />
    </Card>
  )
}

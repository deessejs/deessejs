import { Button } from "@workspace/ui/components/button"
import type { VercelProjectEnvironmentVariableV1 } from "@workspace/contracts/v1"

export function ProjectEnvironmentVariableList({
  scope,
  variables,
  canManage,
  pending,
  onEdit,
  onDelete,
}: {
  scope: "preview" | "production"
  variables: VercelProjectEnvironmentVariableV1[]
  canManage: boolean
  pending: boolean
  onEdit: (variable: VercelProjectEnvironmentVariableV1) => void
  onDelete: (variable: VercelProjectEnvironmentVariableV1) => void
}) {
  if (variables.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No variables are configured for {scope}.
      </p>
    )
  }

  return (
    <ul className="divide-y rounded-md border">
      {variables.map((variable) => (
        <li
          key={`${variable.id}-${scope}`}
          className="flex flex-wrap items-center justify-between gap-3 p-3"
        >
          <div className="min-w-0">
            <p className="font-mono text-sm break-all">{variable.key}</p>
            <p className="text-xs text-muted-foreground">
              {variable.type === "system"
                ? "System"
                : variable.type === "secret"
                  ? "Secret"
                  : "Config"}
              {variable.branch ? ` · Preview branch: ${variable.branch}` : ""}
              {variable.sharedWithOtherTargets
                ? " · Shared with another environment"
                : ""}
              {variable.customEnvironment ? " · Custom environment" : ""}
              {variable.managedExternally ? " · Linked resource" : ""}
              {!variable.editable ? " · Read only" : ""}
            </p>
          </div>
          {canManage && variable.editable ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => onEdit(variable)}
              >
                Replace value
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={() => onDelete(variable)}
              >
                Delete
              </Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

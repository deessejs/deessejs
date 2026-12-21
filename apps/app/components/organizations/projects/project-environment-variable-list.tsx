import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import type { VercelProjectEnvironmentVariableV1 } from "@workspace/contracts/v1"

const updatedAtFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

export function ProjectEnvironmentVariableList({
  scope,
  variables,
  totalCount,
  canManage,
  pending,
  onEdit,
  onDelete,
}: {
  scope: "preview" | "production"
  variables: VercelProjectEnvironmentVariableV1[]
  totalCount: number
  canManage: boolean
  pending: boolean
  onEdit: (variable: VercelProjectEnvironmentVariableV1) => void
  onDelete: (variable: VercelProjectEnvironmentVariableV1) => void
}) {
  if (variables.length === 0) {
    return (
      <div className="rounded-md border border-dashed px-4 py-8 text-center">
        <p className="text-sm font-medium">
          {totalCount === 0
            ? `No ${scope} variables yet`
            : "No matching variables"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {totalCount === 0
            ? "Add a variable to make it available to the next deployment."
            : "Try another key or clear the filter."}
        </p>
      </div>
    )
  }

  return (
    <ul className="divide-y rounded-md border">
      {variables.map((variable) => (
        <li
          key={`${variable.id}-${scope}`}
          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-mono text-sm font-medium break-all">
              {variable.key}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {variable.type === "system"
                  ? "System"
                  : variable.type === "secret"
                    ? "Secret · write only"
                    : "Config"}
              </Badge>
              {variable.branch ? (
                <Badge variant="outline">Preview · {variable.branch}</Badge>
              ) : null}
              {variable.sharedWithOtherTargets ? (
                <Badge variant="outline">Shared target</Badge>
              ) : null}
              {variable.customEnvironment ? (
                <Badge variant="outline">Custom environment</Badge>
              ) : null}
              {variable.managedExternally ? (
                <Badge variant="outline">Linked resource</Badge>
              ) : null}
              {!variable.editable ? (
                <Badge variant="outline">Read only</Badge>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Updated {updatedAtFormatter.format(new Date(variable.updatedAt))}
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

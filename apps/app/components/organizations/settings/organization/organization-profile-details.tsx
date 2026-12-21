import { CopyButton } from "@/components/organizations/settings/organization/copy-button"

export function OrganizationProfileDetails({
  id,
  slug,
  role,
}: {
  id: string
  slug: string
  role: string
}) {
  const workspacePath = `/${slug}`
  return (
    <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <dt className="text-sm text-muted-foreground">Workspace address</dt>
          <dd className="truncate text-sm font-medium">{workspacePath}</dd>
        </div>
        <CopyButton
          value={() =>
            new URL(workspacePath, window.location.origin).toString()
          }
          label="Workspace URL"
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <dt className="text-sm text-muted-foreground">Organization ID</dt>
          <dd className="truncate font-mono text-xs">{id}</dd>
        </div>
        <CopyButton value={() => id} label="Organization ID" />
      </div>
      <div>
        <dt className="text-sm text-muted-foreground">Your role</dt>
        <dd className="text-sm font-medium">{role}</dd>
      </div>
    </dl>
  )
}

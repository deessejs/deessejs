import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import type { InvalidProjectConfig, ProjectConfigInspection } from "@/components/organizations/projects/github-project-config-types"

export function ValidConfigurationResult({
  result,
  isPrivate,
  onImport,
  importPending,
  importError,
  onRetry,
  hostingConfigured,
}: {
  result: ProjectConfigInspection
  isPrivate: boolean
  onImport: (hosting: boolean) => void
  importPending: boolean
  importError: string | null
  hostingConfigured: boolean
  onRetry: () => void
}) {
  if (result.configuration.status !== "valid") return null

  const { configuration } = result
  return (
    <div
      className="flex flex-col gap-4 rounded-lg border border-primary/30 bg-primary/5 p-4"
      role="status"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Valid configuration</Badge>
        <span className="text-sm text-muted-foreground">
          DeesseJS project configuration V{configuration.formatVersion}
        </span>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Default branch revision</dt>
          <dd>
            <code className="break-all">{result.commitSha}</code>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Project paths</dt>
          <dd>{configuration.pathCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Import aliases</dt>
          <dd>{configuration.aliasCount}</dd>
        </div>
      </dl>
      {configuration.pathCount === 0 && configuration.aliasCount === 0 ? (
        <p className="text-sm text-muted-foreground">
          No custom project paths or aliases are configured.
        </p>
      ) : null}
      <p className="border-t pt-3 text-sm text-muted-foreground">
        Importing shares the repository name, link, configuration path, default
        branch, commit, and validation summary with members of this DeesseJS
        organization. Repository files and raw configuration contents stay on
        GitHub.
      </p>
      {isPrivate ? (
        <p className="text-sm text-muted-foreground">
          This is a private repository. Members will see its project metadata;
          GitHub still controls who can open the repository.
        </p>
      ) : null}
      {importError ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm text-destructive">{importError}</p>
          <Button variant="outline" onClick={onRetry} disabled={importPending}>
            Review latest configuration
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={() => onImport(false)} disabled={importPending}>
          Import without Hosting
        </Button>
        <Button onClick={() => onImport(true)} disabled={importPending || !hostingConfigured}>
          {importPending ? "Importing project…" : "Import with Hosting"}
        </Button>
      </div>
      {!hostingConfigured ? (
        <p className="text-sm text-muted-foreground" role="status">
          Hosting is unavailable until the operator configures managed Vercel access.
        </p>
      ) : null}
    </div>
  )
}

export function InvalidConfigurationResult({
  diagnostics,
  commitSha,
}: {
  diagnostics: InvalidProjectConfig["diagnostics"]
  commitSha: string | null
}) {
  return (
    <div
      className="flex flex-col gap-3 rounded-lg border border-destructive/30 p-4"
      role="alert"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="destructive">Invalid configuration</Badge>
        {commitSha ? (
          <code className="text-xs break-all text-muted-foreground">
            {commitSha}
          </code>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Fix these validation issues in the repository before importing it.
      </p>
      <ul className="flex flex-col gap-2">
        {diagnostics.map((diagnostic) => (
          <li
            key={`${diagnostic.code}-${diagnostic.path.join(".") || "deesse.json"}-${diagnostic.message}`}
            className="text-sm"
          >
            <code className="rounded bg-muted px-1 py-0.5">
              {diagnostic.path.length > 0
                ? diagnostic.path.join(".")
                : "deesse.json"}
            </code>
            <span>: {diagnostic.message}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ConfigurationMessage({
  title,
  description,
  commitSha,
  role,
}: {
  title: string
  description: string
  commitSha: string | null
  role: "alert" | "status"
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4" role={role}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={role === "alert" ? "destructive" : "secondary"}>
          {title}
        </Badge>
        {commitSha ? (
          <code className="text-xs break-all text-muted-foreground">
            {commitSha}
          </code>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

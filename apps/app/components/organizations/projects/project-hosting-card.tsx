import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { HostedProjectReady } from "@/components/organizations/projects/hosted-project-ready"

export type ProjectHostingStatus =
  | { state: "ready"; vercelProjectId: string }
  | { state: "needs_reconciliation" }
  | { state: "provisioning" }
  | null

export type ProjectHostingView = {
  hosting: ProjectHostingStatus
  hostingConfigured: boolean
  eligible: boolean
}

type HostingPhase =
  | "needs_reconciliation"
  | "unconfigured"
  | "ineligible"
  | "read_only"
  | "enable"

const HOSTING_NOTICES: Record<Exclude<HostingPhase, "enable">, string> = {
  needs_reconciliation:
    "Hosting needs reconciliation. No Vercel project was attached. Contact support before retrying.",
  unconfigured:
    "Hosting is unavailable until the operator configures managed Vercel access.",
  ineligible: "Hosting is available once the project configuration is valid.",
  read_only: "Only organization owners and admins can enable hosting.",
}

/** The action phase for a project that is not yet linked to Vercel. */
function hostingPhase({
  hosting,
  hostingConfigured,
  eligible,
  canManage,
}: ProjectHostingView & { canManage: boolean }): HostingPhase {
  if (hosting?.state === "needs_reconciliation") return "needs_reconciliation"
  if (!hostingConfigured) return "unconfigured"
  if (!eligible) return "ineligible"
  if (!canManage) return "read_only"
  return "enable"
}

export function ProjectHostingCard({
  canManage,
  pending,
  errorMessage,
  onEnable,
  ...view
}: ProjectHostingView & {
  canManage: boolean
  pending: boolean
  errorMessage: string | null
  onEnable: () => void
}) {
  const phase = hostingPhase({ ...view, canManage })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hosting</CardTitle>
        <CardDescription>
          Create a managed Vercel project for this Deesse project. The GitHub
          repository and project ID stay the same.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <HostingBody
          hosting={view.hosting}
          phase={phase}
          pending={pending}
          onEnable={onEnable}
        />
        {errorMessage && phase === "enable" ? (
          <p className="text-sm text-destructive" role="alert">
            {errorMessage}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

function HostingBody({
  hosting,
  phase,
  pending,
  onEnable,
}: {
  hosting: ProjectHostingStatus
  phase: HostingPhase
  pending: boolean
  onEnable: () => void
}) {
  if (hosting?.state === "ready") {
    return <HostedProjectReady projectId={hosting.vercelProjectId} />
  }
  if (phase !== "enable") {
    return (
      <p
        className={
          phase === "needs_reconciliation"
            ? "text-sm text-destructive"
            : "text-sm text-muted-foreground"
        }
        role={phase === "needs_reconciliation" ? "alert" : undefined}
      >
        {HOSTING_NOTICES[phase]}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      {hosting?.state === "provisioning" ? (
        <p className="text-sm text-muted-foreground">
          Hosting was not finished. Enable hosting again to retry.
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={onEnable}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Enabling hosting..." : "Enable hosting"}
        </Button>
      </div>
    </div>
  )
}

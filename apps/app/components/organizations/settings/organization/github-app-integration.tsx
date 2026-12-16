"use client"

import { useState } from "react"
import { toast } from "sonner"

import { GITHUB_APP_RESULT_MESSAGES } from "@/components/organizations/projects/github-app-messages"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export type GitHubAppStatus = {
  installation: {
    accountLogin: string
    accountType: string
    connectedAt: string
  } | null
  githubAccountLinked: boolean
  canManage: boolean
  appConfigured: boolean
}

function InstallationSummary({
  installation,
  canManage,
}: Pick<GitHubAppStatus, "installation" | "canManage">) {
  return (
    <>
      {installation ? (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">
            Connected to {installation.accountLogin}
          </p>
          <p className="text-sm text-muted-foreground">
            GitHub {installation.accountType.toLowerCase()} installation
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No GitHub installation connected.
        </p>
      )}
      {installation && canManage ? (
        <p className="text-xs text-muted-foreground">
          Disconnecting removes the link from DeesseJS. The installation remains
          active in GitHub.
        </p>
      ) : null}
    </>
  )
}

function GitHubAppActions({
  status,
  pending,
  onConnect,
  onInstall,
  onDisconnect,
}: {
  status: GitHubAppStatus
  pending: boolean
  onConnect: () => void
  onInstall: () => void
  onDisconnect: () => void
}) {
  if (!status.canManage) return null
  if (!status.appConfigured) {
    return (
      <p className="text-sm text-muted-foreground">
        GitHub App credentials are not configured on this environment.
      </p>
    )
  }
  if (!status.githubAccountLinked) {
    return (
      <Button onClick={onConnect} disabled={pending}>
        {pending ? "Redirecting…" : "Connect GitHub account"}
      </Button>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={onInstall} disabled={pending}>
        {pending
          ? "Redirecting…"
          : status.installation
            ? "Change installation"
            : "Install GitHub App"}
      </Button>
      {status.installation ? (
        <Button variant="outline" onClick={onDisconnect} disabled={pending}>
          Disconnect
        </Button>
      ) : null}
    </div>
  )
}

export function GitHubAppIntegration({
  status,
  result,
  onConnect,
  onInstall,
  onDisconnect,
}: {
  status: GitHubAppStatus
  result: string | undefined
  onConnect: () => void
  onInstall: () => void
  onDisconnect: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)

  function connectGitHubAccount() {
    setPending(true)
    onConnect()
  }

  function installGitHubApp() {
    setPending(true)
    onInstall()
  }

  async function disconnectGitHubApp() {
    setPending(true)
    try {
      await onDisconnect()
      toast.success("GitHub App disconnected from this organization")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not disconnect GitHub App"
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>GitHub</CardTitle>
        <CardDescription>
          Connect a GitHub App installation to this DeesseJS organization.
          Repository import will be available in a later step.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        {result && GITHUB_APP_RESULT_MESSAGES[result] ? (
          <p role="status" className="text-sm text-muted-foreground">
            {GITHUB_APP_RESULT_MESSAGES[result]}
          </p>
        ) : null}

        <InstallationSummary
          installation={status.installation}
          canManage={status.canManage}
        />
        <GitHubAppActions
          status={{
            ...status,
            githubAccountLinked:
              status.githubAccountLinked && result !== "githubAccountRequired",
          }}
          pending={pending}
          onConnect={connectGitHubAccount}
          onInstall={installGitHubApp}
          onDisconnect={() => void disconnectGitHubApp()}
        />
      </CardContent>
    </Card>
  )
}

"use client"

import { Button } from "@workspace/ui/components/button"
import type { client } from "@/lib/client"

type Invitation = Awaited<
  ReturnType<(typeof client.rpc)["organization"]["accountInvitations"]>
>[number]

export function AccountInvitations({
  emailVerified,
  invitations,
  isPending,
  isError,
  busyId,
  processed,
  failure,
  onRetry,
  onRespond,
}: {
  emailVerified: boolean
  invitations: Invitation[]
  isPending: boolean
  isError: boolean
  busyId: string | null
  processed: string | null
  failure: string | null
  onRetry: () => void
  onRespond: (
    invitationId: string,
    action: "accept" | "decline",
    slug: string
  ) => void
}) {
  if (!emailVerified) {
    return (
      <p className="text-sm text-muted-foreground">
        Verify your email address to view invitations sent to your account.
      </p>
    )
  }
  if (isPending)
    return <p className="text-sm text-muted-foreground">Loading invitations…</p>
  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm text-destructive">
          Invitations could not be loaded. Please try again.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <section
      className="flex flex-col gap-4"
      aria-label="Incoming organization invitations"
    >
      {failure && (
        <p className="text-sm text-destructive" role="alert">
          {failure}
        </p>
      )}
      {processed && (
        <p className="text-sm text-muted-foreground" role="status">
          {processed}
        </p>
      )}
      {invitations.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          You have no pending organization invitations.
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {invitations.map((invitation) => {
            const expired = invitation.expired
            return (
              <li
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium">{invitation.organizationName}</p>
                  <p className="text-sm text-muted-foreground">
                    Invited by {invitation.inviterName} as{" "}
                    {invitation.role ?? "member"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Expires{" "}
                    {new Date(invitation.expiresAt).toLocaleDateString(
                      "en-US",
                      { timeZone: "UTC" }
                    )}
                  </p>
                  {expired && (
                    <p className="text-sm text-destructive">
                      This invitation has expired.
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    disabled={expired || busyId !== null}
                    onClick={() =>
                      onRespond(
                        invitation.id,
                        "accept",
                        invitation.organizationSlug
                      )
                    }
                  >
                    {busyId === invitation.id ? "Working…" : "Accept"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={expired || busyId !== null}
                    onClick={() =>
                      onRespond(
                        invitation.id,
                        "decline",
                        invitation.organizationSlug
                      )
                    }
                  >
                    Decline
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

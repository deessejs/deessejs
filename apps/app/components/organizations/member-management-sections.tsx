import { Button } from "@workspace/ui/components/button"
import type { PendingInvitation } from "@/components/organizations/pending-invitation-type"

export function MemberRoster({ members, loading }: { members: Array<{ id: string; user: { name: string; email: string }; role: string }>; loading: boolean }) {
  return (
    <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Roster</h2>
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "member" : "members"}
          </p>
        </div>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading members…</p>
        ) : members.length === 0 ? (
          <p className="text-sm text-muted-foreground">No members found.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {member.user.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {member.user.email}
                  </p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground capitalize">
                  {member.role}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
  )
}

export function PendingInvitations({ invitations, loading, busyId, onResend, onCancel }: {
  invitations: PendingInvitation[]
  loading: boolean
  busyId: string | null
  onResend: (invitation: PendingInvitation) => void
  onCancel: (invitationId: string) => void
}) {
  return (
    <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">Pending invitations</h2>
            <p className="text-sm text-muted-foreground">
              Invitations expire after 48 hours. Resending starts a new 48-hour
              period.
            </p>
          </div>
      {loading ? (
            <p className="text-sm text-muted-foreground">
              Loading invitations…
            </p>
          ) : invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              There are no pending invitations.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {invitations.map((invitation) => {
                return (
                  <li
                    key={invitation.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {invitation.email}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Invited by {invitation.inviterName} · Expires{" "}
                        {new Date(invitation.expiresAt).toLocaleDateString(
                          "en-US",
                          { timeZone: "UTC" }
                        )}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === invitation.id}
                        onClick={() => onResend(invitation)}
                      >
                        Resend
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === invitation.id}
                        onClick={() => onCancel(invitation.id)}
                      >
                        Cancel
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

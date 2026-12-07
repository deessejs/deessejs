"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { queryOptions, useQuery } from "@tanstack/react-query"
import { useForm } from "@tanstack/react-form"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

type PendingInvitation = Awaited<
  ReturnType<typeof client.rpc.organization.pendingInvitations>
>[number]

function memberManagementQueryOptions(
  organizationId: string,
  slug: string,
  canManage: boolean
) {
  return queryOptions({
    queryKey: ["organization-members", organizationId, slug, canManage],
    queryFn: async () => {
      const [memberResult, invitationResult] = await Promise.all([
        client.auth.organization.listMembers({
          query: { organizationId, limit: 100, offset: 0 },
        }),
        canManage
          ? client.rpc.organization.pendingInvitations({ slug })
          : Promise.resolve([]),
      ])
      if (memberResult.error) {
        throw new Error(memberResult.error.message ?? "Could not load members.")
      }
      return {
        members: memberResult.data?.members ?? [],
        invitations: invitationResult,
      }
    },
  })
}

export function MemberManagement() {
  const { id: organizationId, slug, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const query = useQuery(
    memberManagementQueryOptions(organizationId, slug, canManage)
  )
  const members = query.data?.members ?? []
  const invitations = query.data?.invitations ?? []
  const displayedFailure = failure ?? query.error?.message ?? null
  const inviteForm = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      const address = value.email.trim()
      if (!address) return
      setSubmitting(true)
      setFailure(null)
      try {
        const { error } = await client.auth.organization.inviteMember({
          email: address,
          role: "member",
          organizationId,
        })
        if (error) {
          setFailure(error.message ?? "The invitation could not be sent.")
          return
        }
        inviteForm.reset()
        toast.success("Invitation sent")
        await query.refetch()
      } catch (error) {
        setFailure(
          error instanceof Error
            ? error.message
            : "The invitation could not be sent."
        )
      } finally {
        setSubmitting(false)
      }
    },
  })

  async function cancelInvitation(invitationId: string) {
    setBusyId(invitationId)
    setFailure(null)
    try {
      const { error } = await client.auth.organization.cancelInvitation({
        invitationId,
      })
      if (error) {
        setFailure(error.message ?? "The invitation could not be canceled.")
        return
      }
      toast.success("Invitation canceled")
      await query.refetch()
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "The invitation could not be canceled."
      )
    } finally {
      setBusyId(null)
    }
  }

  async function resendInvitation(invitation: PendingInvitation) {
    setBusyId(invitation.id)
    setFailure(null)
    try {
      const { error } = await client.auth.organization.inviteMember({
        email: invitation.email,
        role: "member",
        organizationId,
        resend: true,
      })
      if (error) {
        setFailure(error.message ?? "The invitation could not be resent.")
        return
      }
      toast.success("Invitation resent")
      await query.refetch()
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "The invitation could not be resent."
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        <p className="text-sm text-muted-foreground">
          See who belongs to this organization and manage invitations.
        </p>
      </header>

      {displayedFailure && (
        <p className="text-sm text-destructive" role="alert">
          {displayedFailure}
        </p>
      )}

      {canManage && (
        <section className="rounded-lg border p-4">
          <h2 className="text-base font-medium">Invite a member</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            They will join as a member after accepting the invitation.
          </p>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => {
              event.preventDefault()
              void inviteForm.handleSubmit()
            }}
          >
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="member-email">Email address</Label>
              <inviteForm.Field name="email">
                {(field) => (
                  <Input
                    id="member-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="name@example.com"
                  />
                )}
              </inviteForm.Field>
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send invitation"}
            </Button>
          </form>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Roster</h2>
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "member" : "members"}
          </p>
        </div>
        {query.isPending ? (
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

      {canManage && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">Pending invitations</h2>
            <p className="text-sm text-muted-foreground">
              Invitations expire after 48 hours. Resending starts a new 48-hour
              period.
            </p>
          </div>
          {query.isPending ? (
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
                        onClick={() => void resendInvitation(invitation)}
                      >
                        Resend
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === invitation.id}
                        onClick={() => void cancelInvitation(invitation.id)}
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
      )}
    </div>
  )
}

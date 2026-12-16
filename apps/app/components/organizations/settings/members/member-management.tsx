"use client"

import { useState, type ComponentProps } from "react"
import { useForm } from "@tanstack/react-form"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import type { PendingInvitation } from "@/components/organizations/pending-invitation-type"
import {
  MemberRoster,
  PendingInvitations,
} from "@/components/organizations/member-management-sections"
import { MemberManagementHeader } from "@/components/organizations/member-management-header"

export function MemberManagement({
  canManage,
  members,
  invitations,
  loading,
  queryFailure,
  onInvite,
  onCancel,
  onResend,
}: {
  canManage: boolean
  members: ComponentProps<typeof MemberRoster>["members"]
  invitations: ComponentProps<typeof PendingInvitations>["invitations"]
  loading: boolean
  queryFailure: string | null
  onInvite: (email: string) => Promise<void>
  onCancel: (invitationId: string) => Promise<void>
  onResend: (invitation: PendingInvitation) => Promise<void>
}) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const displayedFailure = failure ?? queryFailure
  const inviteForm = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      const address = value.email.trim()
      if (!address) return
      setSubmitting(true)
      setFailure(null)
      try {
        await onInvite(address)
        inviteForm.reset()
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

  async function runInvitationAction(
    invitationId: string,
    action: () => Promise<void>,
    fallbackMessage: string
  ) {
    setBusyId(invitationId)
    setFailure(null)
    try {
      await action()
    } catch (error) {
      setFailure(error instanceof Error ? error.message : fallbackMessage)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <MemberManagementHeader failure={displayedFailure} />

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

      <MemberRoster members={members} loading={loading} />

      {canManage ? (
        <PendingInvitations
          invitations={invitations}
          loading={loading}
          busyId={busyId}
          onResend={(invitation) =>
            void runInvitationAction(
              invitation.id,
              () => onResend(invitation),
              "The invitation could not be resent."
            )
          }
          onCancel={(invitationId) =>
            void runInvitationAction(
              invitationId,
              () => onCancel(invitationId),
              "The invitation could not be canceled."
            )
          }
        />
      ) : null}
    </div>
  )
}

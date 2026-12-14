"use client"

import { useState } from "react"
import { queryOptions, useQuery } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"
import { client } from "@/lib/client"
import type { BillingOrganization } from "@/components/settings/organization-billing-types"

export function ProSeatManager({
  organization,
  capacity,
}: {
  organization: BillingOrganization
  capacity: number
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const members = useQuery(
    queryOptions({
      queryKey: ["organization-pro-seats", organization.id, organization.slug],
      queryFn: async () => {
        const [memberResult, assignments] = await Promise.all([
          client.auth.organization.listMembers({
            query: { organizationId: organization.id, limit: 100, offset: 0 },
          }),
          client.rpc.organization.proSeatAssignments({
            slug: organization.slug,
          }),
        ])
        if (memberResult.error) {
          throw new Error(
            memberResult.error.message ?? "Could not load members."
          )
        }
        return {
          members: memberResult.data?.members ?? [],
          assigned: new Set(assignments.memberIds),
        }
      },
    })
  )
  const assignedCount = members.data?.assigned.size ?? 0

  async function setSeat(memberId: string, assigned: boolean) {
    setFailure(null)
    try {
      await client.rpc.organization.setProSeatAssignment({
        slug: organization.slug,
        memberId,
        assigned,
      })
      await members.refetch()
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : "Seat assignment failed."
      )
    }
  }

  if (capacity < 1) return null
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <div>
        <h3 className="font-medium">Pro seats</h3>
        <p className="text-sm text-muted-foreground">
          {assignedCount} of {capacity} purchased seats assigned.
        </p>
      </div>
      {failure && (
        <p className="text-sm text-destructive" role="alert">
          {failure}
        </p>
      )}
      {members.error && (
        <p className="text-sm text-destructive" role="alert">
          Seat assignments could not be loaded.
        </p>
      )}
      {(members.data?.members ?? []).map((member) => {
        const assigned = members.data?.assigned.has(member.id) ?? false
        return (
          <div
            key={member.user.id}
            className="flex items-center justify-between gap-4"
          >
            <span className="min-w-0 truncate text-sm">
              {member.user.name}{" "}
              <span className="text-muted-foreground">{member.user.email}</span>
            </span>
            <Button
              size="sm"
              variant={assigned ? "outline" : "secondary"}
              disabled={
                members.isFetching || (!assigned && assignedCount >= capacity)
              }
              onClick={() => void setSeat(member.id, !assigned)}
            >
              {assigned ? "Remove seat" : "Assign seat"}
            </Button>
          </div>
        )
      })}
    </section>
  )
}

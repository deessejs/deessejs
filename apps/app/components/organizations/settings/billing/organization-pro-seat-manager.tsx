"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"

export type ProSeatMember = {
  id: string
  user: { id: string; name: string; email: string }
}

export function ProSeatManager({
  capacity,
  members,
  assignedIds,
  isFetching,
  loadFailed,
  onSetSeat,
}: {
  capacity: number
  members: ProSeatMember[]
  assignedIds: ReadonlySet<string>
  isFetching: boolean
  loadFailed: boolean
  onSetSeat: (memberId: string, assigned: boolean) => Promise<void>
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const assignedCount = assignedIds.size

  async function setSeat(memberId: string, assigned: boolean) {
    setFailure(null)
    try {
      await onSetSeat(memberId, assigned)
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
      {loadFailed && (
        <p className="text-sm text-destructive" role="alert">
          Seat assignments could not be loaded.
        </p>
      )}
      {members.map((member) => {
        const assigned = assignedIds.has(member.id)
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
              disabled={isFetching || (!assigned && assignedCount >= capacity)}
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

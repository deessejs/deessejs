import { describe, expect, it, vi } from "vitest"
import {
  createCommunityListDiagnostic,
  type CommunityListDiagnosticEvent,
} from "../../src/observability/community-list-attribution.js"

const START_AT = "2026-12-21T12:00:00.000Z"
const START_MS = Date.parse(START_AT)
const INACTIVE_WINDOWS: Array<{ startAt: string | undefined; now: number }> = [
  { startAt: undefined, now: START_MS },
  { startAt: "invalid", now: START_MS },
  { startAt: "2026-02-30T12:00:00.000Z", now: START_MS },
  { startAt: START_AT, now: START_MS - 1 },
  { startAt: START_AT, now: START_MS + 30 * 60 * 1_000 },
]

function makeDiagnostic(options: {
  startAt?: string
  now?: number
  maxEvents?: number
  emit?: (event: CommunityListDiagnosticEvent) => void
}) {
  const events: CommunityListDiagnosticEvent[] = []
  const emit = options.emit ?? ((event: CommunityListDiagnosticEvent) => events.push(event))
  const diagnose = createCommunityListDiagnostic({
    readStartAt: () => options.startAt,
    emit,
    now: () => options.now ?? START_MS,
    ...(options.maxEvents === undefined ? {} : { maxEvents: options.maxEvents }),
  })
  return { diagnose, events }
}

describe("community-list attribution diagnostic", () => {
  it.each(INACTIVE_WINDOWS)("does not emit outside the configured window", ({ startAt, now }) => {
    const { diagnose, events } = makeDiagnostic({
      startAt: startAt ?? undefined,
      now,
    })

    diagnose(false)

    expect(events).toHaveLength(0)
  })

  it("emits fixed labels for a successful operation inside the configured window", () => {
    const { diagnose, events } = makeDiagnostic({
      startAt: START_AT,
      now: START_MS + 1,
    })

    diagnose(true)
    diagnose(false)

    expect(events).toEqual([
      {
        event: "community_list_database_read_succeeded",
        callerContext: "validated_session",
      },
      {
        event: "community_list_database_read_succeeded",
        callerContext: "unknown",
      },
    ])
  })

  it("includes only a valid opaque attempt ID for pair matching", () => {
    const { diagnose, events } = makeDiagnostic({ startAt: START_AT })
    const attemptId = "123e4567-e89b-42d3-a456-426614174000"

    diagnose(false, attemptId)
    diagnose(false, "raw user supplied value")

    expect(events).toEqual([
      {
        event: "community_list_database_read_succeeded",
        callerContext: "unknown",
        attemptId,
      },
      {
        event: "community_list_database_read_succeeded",
        callerContext: "unknown",
      },
    ])
  })

  it("caps emissions per process", () => {
    const { diagnose, events } = makeDiagnostic({
      startAt: START_AT,
      maxEvents: 1,
    })

    diagnose(false)
    diagnose(false)

    expect(events).toHaveLength(1)
  })

  it("swallows logging failures", () => {
    const emit = vi.fn(() => {
      throw new Error("logger unavailable")
    })
    const { diagnose } = makeDiagnostic({ startAt: START_AT, emit })

    expect(() => diagnose(false)).not.toThrow()
    expect(emit).toHaveBeenCalledOnce()
  })
})

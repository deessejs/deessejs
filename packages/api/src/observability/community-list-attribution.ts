import { logger } from "@/constants/logger.js"

const START_AT_ENV = "DEESSE_COMMUNITY_LIST_DIAGNOSTIC_START_AT"
const WINDOW_MS = 30 * 60 * 1_000
const MAX_EVENTS_PER_PROCESS = 256
const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

export type CommunityListCallerContext = "validated_session" | "unknown"

export type CommunityListDiagnosticEvent = {
  event: "community_list_database_read_succeeded"
  callerContext: CommunityListCallerContext
  attemptId?: string
}

const COMMUNITY_ATTEMPT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type DiagnosticOptions = {
  readStartAt: () => string | undefined
  emit: (event: CommunityListDiagnosticEvent) => void
  now?: () => number
  maxEvents?: number
}

function parseStartAt(value: string | undefined): number | null {
  if (!value || !UTC_TIMESTAMP.test(value)) return null
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return null
  return new Date(timestamp).toISOString() === value ? timestamp : null
}

export function createCommunityListDiagnostic({
  readStartAt,
  emit,
  now = Date.now,
  maxEvents = MAX_EVENTS_PER_PROCESS,
}: DiagnosticOptions): (hasValidatedSession: boolean, attemptId?: string | null) => void {
  let emitted = 0

  return (hasValidatedSession, untrustedAttemptId) => {
    const startAt = parseStartAt(readStartAt())
    const timestamp = now()
    if (
      startAt === null ||
      timestamp < startAt ||
      timestamp >= startAt + WINDOW_MS ||
      emitted >= maxEvents
    ) {
      return
    }

    emitted += 1
    try {
      emit({
        event: "community_list_database_read_succeeded",
        callerContext: hasValidatedSession ? "validated_session" : "unknown",
        ...(untrustedAttemptId && COMMUNITY_ATTEMPT_ID.test(untrustedAttemptId)
          ? { attemptId: untrustedAttemptId }
          : {}),
      })
    } catch {
      // Attribution output must never change the catalogue response.
    }
  }
}

const diagnostic = createCommunityListDiagnostic({
  readStartAt: () => process.env[START_AT_ENV],
  emit: (event) => logger.info(event.event, { callerContext: event.callerContext }),
})

/** Record only after the database-backed Core read has resolved successfully. */
export function recordCommunityListDatabaseRead(
  hasValidatedSession: boolean,
  attemptId?: string | null
): void {
  diagnostic(hasValidatedSession, attemptId)
}

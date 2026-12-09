import { insertPlaybookSignup, listPlaybookSignupRows, updatePlaybookSignupOutcome } from "@workspace/database/queries/playbook/signups"

export async function recordPlaybookSignup(input: {
  email: string
  requestId: string
  consentMarketing: boolean | null
}) {
  return insertPlaybookSignup(input)
}

export async function recordPlaybookEmailOutcome(input: {
  id: string
  emailStatus: "accepted" | "failed" | "unknown"
  providerEmailId: string | null
}) {
  return updatePlaybookSignupOutcome(input)
}

export async function listPlaybookSignups(input: {
  limit: number
  offset: number
}) {
  return listPlaybookSignupRows(input)
}

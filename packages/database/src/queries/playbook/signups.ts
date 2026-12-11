import { desc, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { playbookSignups } from "../../schema/index.js"

export async function insertPlaybookSignup(input: {
  email: string
  requestId: string
  consentMarketing: boolean | null
}): Promise<{ id: string } | undefined> {
  const [created] = await db
    .insert(playbookSignups)
    .values(input)
    .returning({ id: playbookSignups.id })
  return created
}

export async function updatePlaybookSignupOutcome(input: {
  id: string
  emailStatus: "accepted" | "failed" | "unknown"
  providerEmailId: string | null
}): Promise<void> {
  await db
    .update(playbookSignups)
    .set({ emailStatus: input.emailStatus, providerEmailId: input.providerEmailId })
    .where(eq(playbookSignups.id, input.id))
}

export async function listPlaybookSignupRows(input: {
  limit: number
  offset: number
}) {
  return db
    .select({
      id: playbookSignups.id,
      email: playbookSignups.email,
      submittedAt: playbookSignups.submittedAt,
      requestId: playbookSignups.requestId,
      consentMarketing: playbookSignups.consentMarketing,
      emailStatus: playbookSignups.emailStatus,
      providerEmailId: playbookSignups.providerEmailId,
    })
    .from(playbookSignups)
    .orderBy(desc(playbookSignups.submittedAt), desc(playbookSignups.id))
    .limit(input.limit + 1)
    .offset(input.offset)
}

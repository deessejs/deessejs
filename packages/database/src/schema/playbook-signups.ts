import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

export const playbookEmailStatus = pgEnum("playbook_email_status", [
  "pending",
  "accepted",
  "failed",
  "unknown",
])

export const playbookSignups = pgTable(
  "playbook_signups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    requestId: text("request_id").notNull(),
    consentMarketing: boolean("consent_marketing"),
    emailStatus: playbookEmailStatus("email_status")
      .notNull()
      .default("pending"),
    providerEmailId: text("provider_email_id"),
  },
  (table) => [
    index("playbook_signups_submitted_at_id_idx").on(
      table.submittedAt.desc(),
      table.id.desc()
    ),
  ]
)

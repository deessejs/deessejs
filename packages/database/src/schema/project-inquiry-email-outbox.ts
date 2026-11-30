import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { projectInquiries } from "./project-inquiries.js"

export const projectInquiryEmailKind = pgEnum("project_inquiry_email_kind", [
  "acknowledgement",
  "support_notification",
])

export const projectInquiryEmailState = pgEnum("project_inquiry_email_state", [
  "pending",
  "processing",
  "sent",
  "failed",
])

export const projectInquiryEmailOutbox = pgTable(
  "project_inquiry_email_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => projectInquiries.id, { onDelete: "cascade" }),
    kind: projectInquiryEmailKind("kind").notNull(),
    state: projectInquiryEmailState("state").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .defaultNow(),
    lockedUntil: timestamp("locked_until", {
      withTimezone: true,
      mode: "date",
    }),
    claimToken: uuid("claim_token"),
    sentAt: timestamp("sent_at", { withTimezone: true, mode: "date" }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("project_inquiry_email_outbox_inquiry_kind_uidx").on(
      table.inquiryId,
      table.kind
    ),
    index("project_inquiry_email_outbox_pending_idx").on(
      table.state,
      table.nextAttemptAt
    ),
  ]
)

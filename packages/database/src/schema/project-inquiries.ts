import { sql } from "drizzle-orm"
import {
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { user } from "@/schema/auth.js"

export const projectInquiryProjectType = pgEnum(
  "project_inquiry_project_type",
  ["mobile_app", "saas", "api", "package_sdk", "mcp_integration", "other"]
)
export const projectInquiryStatus = pgEnum("project_inquiry_status", [
  "new",
  "in_review",
  "qualified",
  "closed",
  "spam",
])

export const projectInquiries = pgTable(
  "project_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    status: projectInquiryStatus("status").notNull().default("new"),
    fullName: text("full_name").notNull(),
    workEmail: text("work_email").notNull(),
    projectTypes: projectInquiryProjectType("project_types").array().notNull(),
    message: text("message").notNull(),
    companyName: text("company_name"),
    companySize: text("company_size"),
    companyWebsite: text("company_website"),
    idempotencyKey: uuid("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    statusUpdatedAt: timestamp("status_updated_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .defaultNow(),
    statusUpdatedBy: text("status_updated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "project_inquiries_required_fields_check",
      sql`length(trim(${table.fullName})) > 0 AND length(trim(${table.workEmail})) > 0 AND length(trim(${table.message})) >= 20 AND length(trim(${table.message})) <= 2000 AND (${table.companyName} IS NULL OR (length(trim(${table.companyName})) > 0 AND length(${table.companyName}) <= 200)) AND (${table.companySize} IS NULL OR (length(trim(${table.companySize})) > 0 AND length(${table.companySize}) <= 100)) AND (${table.companyWebsite} IS NULL OR (length(trim(${table.companyWebsite})) > 0 AND length(${table.companyWebsite}) <= 2048))`
    ),
    check(
      "project_inquiries_project_types_check",
      sql`cardinality(${table.projectTypes}) > 0 AND array_position(${table.projectTypes}, NULL) IS NULL`
    ),
    check(
      "project_inquiries_fingerprint_check",
      sql`${table.requestFingerprint} ~ '^[a-f0-9]{64}$'`
    ),
    uniqueIndex("project_inquiries_idempotency_key_uidx").on(
      table.idempotencyKey
    ),
    index("project_inquiries_created_at_id_idx").on(
      table.createdAt.desc(),
      table.id.desc()
    ),
    index("project_inquiries_status_created_at_id_idx").on(
      table.status,
      table.createdAt.desc(),
      table.id.desc()
    ),
    index("project_inquiries_project_types_gin_idx").using(
      "gin",
      table.projectTypes
    ),
  ]
)

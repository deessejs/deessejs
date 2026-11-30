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
import { user } from "./auth.js"

export const enterpriseInquiryRequestType = pgEnum(
  "enterprise_inquiry_request_type",
  ["enterprise", "delivery"]
)
export const enterpriseInquiryStatus = pgEnum("enterprise_inquiry_status", [
  "new",
  "in_review",
  "qualified",
  "closed",
  "spam",
])

export const enterpriseInquiries = pgTable(
  "enterprise_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestType: enterpriseInquiryRequestType("request_type").notNull(),
    status: enterpriseInquiryStatus("status").notNull().default("new"),
    fullName: text("full_name").notNull(),
    workEmail: text("work_email").notNull(),
    companyName: text("company_name"),
    message: text("message"),
    companySize: text("company_size"),
    companyWebsite: text("company_website"),
    countryCode: text("country_code"),
    region: text("region"),
    repositoryUrl: text("repository_url"),
    architecture: text("architecture"),
    targetDatabaseCloud: text("target_database_cloud"),
    deadline: text("deadline"),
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
      "enterprise_inquiries_request_fields_check",
      sql`(
    (length(trim(${table.fullName})) > 0 AND length(trim(${table.workEmail})) > 0 AND (
      (${table.requestType} = 'enterprise' AND ${table.companyName} IS NOT NULL AND length(trim(${table.companyName})) > 0 AND ${table.message} IS NOT NULL AND length(trim(${table.message})) >= 20 AND ${table.repositoryUrl} IS NULL AND ${table.architecture} IS NULL AND ${table.targetDatabaseCloud} IS NULL AND ${table.deadline} IS NULL)
    OR
      (${table.requestType} = 'delivery' AND ${table.message} IS NULL AND ${table.companySize} IS NULL AND ${table.companyWebsite} IS NULL AND ${table.countryCode} IS NULL AND ${table.region} IS NULL AND ${table.repositoryUrl} IS NOT NULL AND ${table.architecture} IS NOT NULL AND ${table.architecture} IN ('saas-multi-tenant', 'e-commerce', 'internal-portal', 'top-of-funnel') AND ${table.targetDatabaseCloud} IS NOT NULL AND length(trim(${table.targetDatabaseCloud})) > 0 AND ${table.deadline} IS NOT NULL AND ${table.deadline} IN ('under-2-weeks', '1-month', 'flexible'))
    ))
  )`
    ),
    check(
      "enterprise_inquiries_fingerprint_check",
      sql`${table.requestFingerprint} ~ '^[a-f0-9]{64}$'`
    ),
    uniqueIndex("enterprise_inquiries_idempotency_key_uidx").on(
      table.idempotencyKey
    ),
    index("enterprise_inquiries_created_at_id_idx").on(
      table.createdAt.desc(),
      table.id.desc()
    ),
    index("enterprise_inquiries_request_type_created_at_id_idx").on(
      table.requestType,
      table.createdAt.desc(),
      table.id.desc()
    ),
    index("enterprise_inquiries_status_created_at_id_idx").on(
      table.status,
      table.createdAt.desc(),
      table.id.desc()
    ),
  ]
)

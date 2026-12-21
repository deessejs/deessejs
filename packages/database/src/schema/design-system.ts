import { sql } from "drizzle-orm"
import {
  check,
  bigint,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { user } from "@/schema/auth.js"
import { storageObjects } from "@/schema/avatars.js"

export const designSystemKind = pgEnum("design_system_kind", [
  "component",
  "section",
])
export const designSystemEventType = pgEnum("design_system_event_type", [
  "publish",
  "rollback",
  "unpublish",
])
export const designSystemReviewDecision = pgEnum(
  "design_system_review_decision",
  ["approved", "rejected"]
)

/** Global-only identity and active immutable version pointer. */
export const designSystemItems = pgTable(
  "design_system_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: designSystemKind("kind").notNull(),
    slug: text("slug").notNull(),
    currentVersion: integer("current_version"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("design_system_items_slug_uidx").on(table.slug),
    check(
      "design_system_items_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`
    ),
    check(
      "design_system_items_current_version_check",
      sql`${table.currentVersion} IS NULL OR ${table.currentVersion} > 0`
    ),
  ]
)

/** One replaceable private draft per item. Snapshot fields are exact plain text. */
export const designSystemDrafts = pgTable(
  "design_system_drafts",
  {
    itemId: uuid("item_id")
      .primaryKey()
      .references(() => designSystemItems.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    metadata: text("metadata").notNull(),
    registryItem: text("registry_item").notNull(),
    contentDigest: text("content_digest").notNull(),
    previewImageObjectId: uuid("preview_image_object_id"),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("design_system_drafts_revision_check", sql`${table.revision} > 0`),
    check(
      "design_system_drafts_digest_check",
      sql`${table.contentDigest} ~ '^[a-f0-9]{64}$'`
    ),
    foreignKey({
      name: "ds_drafts_preview_object_fk",
      columns: [table.previewImageObjectId],
      foreignColumns: [storageObjects.id],
    }).onDelete("restrict"),
  ]
)

/** Immutable published source snapshot. Updates are not part of the API. */
export const designSystemVersions = pgTable(
  "design_system_versions",
  {
    itemId: uuid("item_id")
      .notNull()
      .references(() => designSystemItems.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    metadata: text("metadata").notNull(),
    registryItem: text("registry_item").notNull(),
    contentDigest: text("content_digest").notNull(),
    previewImageObjectId: uuid("preview_image_object_id"),
    publishedBy: text("published_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.itemId, table.version],
      name: "design_system_versions_pk",
    }),
    check("design_system_versions_version_check", sql`${table.version} > 0`),
    check(
      "design_system_versions_digest_check",
      sql`${table.contentDigest} ~ '^[a-f0-9]{64}$'`
    ),
    index("design_system_versions_published_idx").on(
      table.itemId,
      table.publishedAt.desc()
    ),
    foreignKey({
      name: "ds_versions_preview_object_fk",
      columns: [table.previewImageObjectId],
      foreignColumns: [storageObjects.id],
    }).onDelete("restrict"),
  ]
)

/** Review decisions bind approval to one saved source and preview digest. */
export const designSystemReviews = pgTable(
  "design_system_reviews",
  {
    id: bigint("id", { mode: "number" })
      .generatedByDefaultAsIdentity()
      .primaryKey(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => designSystemItems.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    contentDigest: text("content_digest").notNull(),
    decision: designSystemReviewDecision("decision").notNull(),
    comment: text("comment"),
    reviewerId: text("reviewer_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("design_system_reviews_item_idx").on(
      table.itemId,
      table.reviewedAt.desc()
    ),
    check("design_system_reviews_revision_check", sql`${table.revision} > 0`),
    check(
      "design_system_reviews_digest_check",
      sql`${table.contentDigest} ~ '^[a-f0-9]{64}$'`
    ),
  ]
)

/** Short-lived private uploads, promoted to storage_objects only after inspection. */
export const designSystemImageUploads = pgTable(
  "design_system_image_uploads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => designSystemItems.id, { onDelete: "cascade" }),
    objectId: uuid("object_id")
      .notNull()
      .unique()
      .references(() => storageObjects.id, { onDelete: "cascade" }),
    stagedKey: text("staged_key").notNull().unique(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expectedContentType: text("expected_content_type").notNull(),
    expectedByteSize: integer("expected_byte_size").notNull(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "date",
    }),
    completionClaimedAt: timestamp("completion_claimed_at", {
      withTimezone: true,
      mode: "date",
    }),
    stagedDeletedAt: timestamp("staged_deleted_at", {
      withTimezone: true,
      mode: "date",
    }),
    cleanupClaimedAt: timestamp("cleanup_claimed_at", {
      withTimezone: true,
      mode: "date",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("design_system_image_uploads_expiry_idx").on(
      table.completedAt,
      table.expiresAt
    ),
    index("design_system_image_uploads_cleanup_idx").on(
      table.cleanupClaimedAt,
      table.expiresAt
    ),
    index("design_system_image_uploads_stage_cleanup_idx").on(
      table.completedAt,
      table.stagedDeletedAt,
      table.completionClaimedAt
    ),
  ]
)

/** Append-only publication history. */
export const designSystemPublicationEvents = pgTable(
  "design_system_publication_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    itemId: uuid("item_id").notNull(),
    eventType: designSystemEventType("event_type").notNull(),
    fromVersion: integer("from_version"),
    toVersion: integer("to_version"),
    reason: text("reason"),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "design_system_events_item_fk",
      columns: [table.itemId],
      foreignColumns: [designSystemItems.id],
    }).onDelete("restrict"),
    index("design_system_publication_events_item_idx").on(
      table.itemId,
      table.occurredAt.desc()
    ),
  ]
)

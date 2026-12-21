import {
  index,
  foreignKey,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { githubProject } from "@/schema/github-app.js"
import { user } from "@/schema/auth.js"

export const managedDatabaseResource = pgTable(
  "managed_database_resource",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => githubProject.id, { onDelete: "cascade" }),
    environment: text("environment").notNull(),
    name: text("name").notNull(),
    regionId: text("region_id").notNull(),
    status: text("status").notNull().default("provisioning"),
    providerProjectId: text("provider_project_id"),
    providerBranchId: text("provider_branch_id"),
    providerDatabaseName: text("provider_database_name"),
    providerDeletedAt: timestamp("provider_deleted_at", { withTimezone: true }),
    recoveryExpiresAt: timestamp("recovery_expires_at", { withTimezone: true }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("managed_database_resource_project_env_name_uidx").on(
      table.projectId,
      table.environment,
      table.name
    ),
    index("managed_database_resource_project_idx").on(table.projectId),
  ]
)

export const managedDatabaseCredential = pgTable(
  "managed_database_credential",
  {
    id: text("id").primaryKey(),
    databaseId: text("database_id").notNull(),
    purpose: text("purpose").notNull(),
    roleName: text("role_name").notNull(),
    encryptedUri: text("encrypted_uri").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("managed_database_credential_database_purpose_uidx").on(
      table.databaseId,
      table.purpose
    ),
    foreignKey({
      columns: [table.databaseId],
      foreignColumns: [managedDatabaseResource.id],
      name: "mdb_credential_database_fk",
    }).onDelete("cascade"),
  ]
)

export const managedDatabaseOperation = pgTable(
  "managed_database_operation",
  {
    id: text("id").primaryKey(),
    databaseId: text("database_id").notNull(),
    type: text("type").notNull(),
    status: text("status").notNull().default("pending"),
    idempotencyKey: text("idempotency_key").notNull(),
    providerOperationId: text("provider_operation_id"),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    errorCode: text("error_code"),
    safeErrorSummary: text("safe_error_summary"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("managed_database_operation_idempotency_uidx").on(
      table.idempotencyKey
    ),
    index("managed_database_operation_database_idx").on(
      table.databaseId,
      table.createdAt
    ),
    foreignKey({
      columns: [table.databaseId],
      foreignColumns: [managedDatabaseResource.id],
      name: "mdb_operation_database_fk",
    }).onDelete("cascade"),
  ]
)

export const managedDatabaseAudit = pgTable(
  "managed_database_audit",
  {
    id: text("id").primaryKey(),
    databaseId: text("database_id").notNull(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    action: text("action").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("managed_database_audit_database_idx").on(
      table.databaseId,
      table.createdAt
    ),
    foreignKey({
      columns: [table.databaseId],
      foreignColumns: [managedDatabaseResource.id],
      name: "mdb_audit_database_fk",
    }).onDelete("cascade"),
  ]
)

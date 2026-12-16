import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"
import { githubProject } from "@/schema/github-app.js"
import { organization } from "@/schema/auth.js"

/** A Deesse-created empty Vercel project owned by one organization project. */
export const managedVercelProject = pgTable(
  "managed_vercel_project",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => githubProject.id, { onDelete: "cascade" }),
    vercelTeamId: text("vercel_team_id").notNull(),
    vercelProjectId: text("vercel_project_id"),
    operationKey: text("operation_key").notNull(),
    projectName: text("project_name").notNull(),
    state: text("state").notNull().default("provisioning"),
    createRequestedAt: timestamp("create_requested_at", { withTimezone: true })
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("managed_vercel_project_org_project_uidx").on(
      table.organizationId,
      table.projectId
    ),
    uniqueIndex("managed_vercel_project_team_project_uidx").on(
      table.vercelTeamId,
      table.vercelProjectId
    ),
    uniqueIndex("managed_vercel_project_operation_uidx").on(
      table.operationKey
    ),
  ]
)

export type ManagedVercelProjectRow = typeof managedVercelProject.$inferSelect

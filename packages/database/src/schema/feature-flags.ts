import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

export const featureFlagState = pgTable(
  "feature_flag_state",
  {
    environment: text("environment", {
      enum: ["development", "test", "preview", "production"],
    }).notNull(),
    key: text("key", { enum: ["managed-databases"] }).notNull(),
    enabled: boolean("enabled").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.environment, table.key],
      name: "feature_flag_state_pk",
    }),
    check(
      "feature_flag_state_key_check",
      sql`${table.key} = 'managed-databases'`
    ),
    check(
      "feature_flag_state_environment_check",
      sql`${table.environment} IN ('development', 'test', 'preview', 'production')`
    ),
  ]
)

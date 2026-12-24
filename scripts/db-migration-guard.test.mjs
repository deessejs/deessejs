import assert from "node:assert/strict"
import test from "node:test"

import {
  isCurrentBranchCommit,
  verifyMigrationTarget,
} from "./db-migration-guard.mjs"

const endpointId = "ep-bold-sea-bn4q7hpd"

test("accepts the configured direct Neon endpoint", () => {
  assert.equal(
    verifyMigrationTarget(
      `postgresql://migrator:secret@${endpointId}.us-east-2.aws.neon.tech/app`,
      endpointId,
    ),
    true,
  )
})

test("rejects missing and malformed connection URLs without echoing them", () => {
  assert.throws(() => verifyMigrationTarget(undefined, endpointId), /missing/)
  assert.throws(() => verifyMigrationTarget("not-a-url", endpointId), /malformed/)
})

test("rejects a wrong endpoint, pooled endpoint, or non-Postgres URL", () => {
  assert.throws(
    () => verifyMigrationTarget("postgresql://migrator:secret@ep-wrong.us-east-2.aws.neon.tech/app", endpointId),
    /approved direct Neon endpoint/,
  )
  assert.throws(
    () => verifyMigrationTarget(`postgresql://migrator:secret@${endpointId}-pooler.us-east-2.aws.neon.tech/app`, endpointId),
    /approved direct Neon endpoint/,
  )
  assert.throws(
    () => verifyMigrationTarget(`https://user:secret@${endpointId}.us-east-2.aws.neon.tech/app`, endpointId),
    /PostgreSQL/,
  )
})

test("rejects stale and reordered runs while accepting only the current branch tip", () => {
  assert.equal(isCurrentBranchCommit("current", "current"), true)
  assert.equal(isCurrentBranchCommit("older", "current"), false)
  assert.equal(isCurrentBranchCommit("", "current"), false)
})

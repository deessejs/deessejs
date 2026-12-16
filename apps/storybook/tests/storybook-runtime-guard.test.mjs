import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { test } from "node:test"
import { checkStorybookRuntime } from "../scripts/storybook-runtime-guard.mjs"

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const fixture = path.join(
  appRoot,
  "tests",
  "guard-fixtures",
  "runtime-violation"
)
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://guard.invalid/api/v1"

test("the runtime guard reports the deliberate real requests of a fixture", async () => {
  const violations = await checkStorybookRuntime({
    staticDir: fixture,
    apiBaseUrl,
  })
  assert.ok(
    violations.some(
      (violation) => violation.url === "http://guard.invalid/api/v1/templates"
    ),
    "the external-host request must be reported"
  )
  assert.ok(
    violations.some((violation) =>
      violation.url.endsWith("/api/v1/auth/get-session")
    ),
    "the local API path must be reported"
  )
})

test("the runtime guard passes on the built Storybook", async () => {
  const staticDir = path.join(appRoot, "storybook-static")
  assert.ok(existsSync(staticDir), "build Storybook before running this test")
  const violations = await checkStorybookRuntime({ staticDir, apiBaseUrl })
  assert.deepEqual(violations, [])
})

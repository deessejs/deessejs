import { spawnSync } from "node:child_process"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const typeScriptCli = require.resolve("typescript/bin/tsc")
const projects = ["tsconfig.source-contract.json", "tsconfig.consumer.json"]
let failed = false

for (const project of projects) {
  const result = spawnSync(
    process.execPath,
    [typeScriptCli, "--noEmit", "-p", project],
    { stdio: "inherit" }
  )
  if (result.error) throw result.error
  if (result.status !== 0) {
    failed = true
    console.error(
      `${project} failed${result.status === null ? ` with signal ${result.signal ?? "unknown"}` : ` with exit code ${result.status}`}`
    )
  }
}

process.exitCode = failed ? 1 : 0

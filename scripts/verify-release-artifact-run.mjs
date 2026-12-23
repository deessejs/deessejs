import { readFileSync } from "node:fs"

const trustedBranches = new Set(["main", "staging"])
const fullSha = /^[0-9a-f]{40,64}$/

export function verifyReleaseArtifactRun(run) {
  if (!run || run.event !== "workflow_dispatch" || run.conclusion !== "success") {
    throw new Error("Selected run is not a successful release-artifacts workflow_dispatch.")
  }
  if (!trustedBranches.has(run.head_branch)) {
    throw new Error("Release artifacts must be built by a run dispatched from staging or main.")
  }
  const expectedPath = `.github/workflows/release-artifacts.yml@refs/heads/${run.head_branch}`
  if (run.path !== expectedPath) {
    throw new Error(`Selected run did not use the release-artifacts workflow from ${run.head_branch}.`)
  }
  if (typeof run.head_sha !== "string" || !fullSha.test(run.head_sha)) {
    throw new Error("Selected release-artifacts run has an invalid builder head SHA.")
  }
  return run.head_sha
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  try {
    const [runPath] = process.argv.slice(2)
    if (!runPath) throw new Error("Expected a workflow-run JSON file.")
    const run = JSON.parse(readFileSync(runPath, "utf8"))
    process.stdout.write(`${verifyReleaseArtifactRun(run)}\n`)
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}

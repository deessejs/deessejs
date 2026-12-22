export function verifyMigrationTarget(value, expectedEndpointId) {
  if (!value) throw new Error("DATABASE_URL is missing")

  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error("DATABASE_URL is malformed")
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use PostgreSQL")
  }

  if (
    !expectedEndpointId ||
    !url.hostname.startsWith(`${expectedEndpointId}.`) ||
    url.hostname.includes("-pooler.")
  ) {
    throw new Error("DATABASE_URL does not target the approved direct Neon endpoint")
  }

  return true
}

export function isCurrentBranchCommit(runSha, branchTipSha) {
  return Boolean(runSha && branchTipSha && runSha === branchTipSha)
}

if (process.argv[2] === "verify-target") {
  try {
    verifyMigrationTarget(process.env.DATABASE_URL, process.env.EXPECTED_ENDPOINT_ID)
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Migration target validation failed")
    process.exitCode = 1
  }
}

if (process.argv[2] === "verify-commit") {
  if (!isCurrentBranchCommit(process.env.GITHUB_SHA, process.env.BRANCH_TIP_SHA)) {
    console.error("Migration commit does not match the current branch tip")
    process.exitCode = 1
  }
}

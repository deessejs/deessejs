import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { verifyVersionPackagesBranchTree } from "./verify-version-packages-branch-tree.mjs"

const versionBranch = "automation/version-packages"

export function isVersionPackagesPullRequest({ repository, headRepository, headRef, baseRef }) {
  return (
    typeof repository === "string" &&
    typeof headRepository === "string" &&
    repository.toLowerCase() === headRepository.toLowerCase() &&
    headRef === versionBranch &&
    baseRef === "staging"
  )
}

export function assertCurrentVersionPackagesSource(latestSourceSha, currentStagingSha) {
  if (latestSourceSha !== currentStagingSha) {
    throw new Error(
      `The version-preparation tree is stale: latest verified source ${latestSourceSha} does not match staging ${currentStagingSha}.`,
    )
  }
}

export function validateVersionPackagesPullRequest({
  repository,
  headRepository,
  headRef,
  baseRef,
  headSha,
  remoteHeadSha,
  currentStagingSha,
  repositoryRoot,
}) {
  if (!isVersionPackagesPullRequest({ repository, headRepository, headRef, baseRef })) {
    throw new Error("The pull request is not the same-repository staging version-preparation PR.")
  }
  if (!/^[0-9a-f]{40,64}$/.test(headSha ?? "") || headSha !== remoteHeadSha) {
    throw new Error("The pull request head no longer matches the reserved rolling version branch.")
  }
  if (!/^[0-9a-f]{40,64}$/.test(currentStagingSha ?? "")) {
    throw new Error("The current staging head is missing or malformed.")
  }

  const result = verifyVersionPackagesBranchTree({
    headSha,
    currentSourceSha: currentStagingSha,
    repositoryRoot,
  })
  assertCurrentVersionPackagesSource(result.latestSourceSha, currentStagingSha)
  return result
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const [headSha, remoteHeadSha, currentStagingSha] = process.argv.slice(2)
    const result = validateVersionPackagesPullRequest({
      repository: process.env.REPOSITORY,
      headRepository: process.env.HEAD_REPOSITORY,
      headRef: process.env.HEAD_REF,
      baseRef: process.env.BASE_REF,
      headSha,
      remoteHeadSha,
      currentStagingSha,
    })
    process.stdout.write(`Validated current version-preparation PR at ${result.headSha}.\n`)
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}

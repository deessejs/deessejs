import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const isAllowedVersionPath = (path) =>
  path === "pnpm-lock.yaml" ||
  (/^(apps|packages|examples)\/.+\/(package\.json|CHANGELOG\.md)$/.test(path) &&
    !path.includes("/node_modules/")) ||
  path === ".changeset/ledger.yaml" ||
  /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(path)

export function validateGeneratedVersionCommit({ author, email, message, parents, changedPaths, currentSource }) {
  if (author !== "github-actions[bot]" || email !== "github-actions[bot]@users.noreply.github.com") {
    throw new Error("Existing version branch head is not authored by the release automation bot.")
  }
  if (parents.length !== 1) throw new Error("Existing version branch head is not a single-parent generated commit.")

  const marker = /^Version-Packages-Source: ([0-9a-f]{40,64})$/m.exec(message)
  if (!marker || marker[1] !== parents[0]) {
    throw new Error("Existing version branch head does not have a source marker matching its parent.")
  }
  if (!changedPaths.length || changedPaths.some((path) => !isAllowedVersionPath(path))) {
    throw new Error("Existing version branch contains paths outside the generated version allowlist.")
  }
  if (currentSource && marker[1] !== currentSource && !isAncestor(marker[1], currentSource)) {
    throw new Error("Existing version branch was generated from a commit outside current staging history.")
  }
  return marker[1]
}

function isAncestor(ancestor, descendant) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], { stdio: "ignore" })
    return true
  } catch {
    return false
  }
}

function validateCurrentDiff() {
  const changed = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3))

  const unexpected = changed.filter((path) => !isAllowedVersionPath(path))
  if (unexpected.length > 0) {
    console.error("::error::Changesets generated changes outside the version preparation allowlist:")
    for (const path of unexpected) console.error(`::error::${path}`)
    process.exit(1)
  }

  if (changed.length === 0) {
    console.error("::error::Changeset status reported work, but versioning changed no files.")
    process.exit(1)
  }
}

function validateExistingBranch(head, currentSource) {
  const [author, email, message, parentList] = execFileSync(
    "git",
    ["show", "-s", "--format=%an%x00%ae%x00%B%x00%P", head],
    { encoding: "utf8" },
  ).split("\0")
  const parents = (parentList ?? "").trim().split(/\s+/).filter(Boolean)
  if (parents.length !== 1) {
    validateGeneratedVersionCommit({ author, email, message, parents, changedPaths: [], currentSource })
  }
  const changedPaths = execFileSync("git", ["diff", "--name-only", `${parents[0]}..${head}`], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean)
  validateGeneratedVersionCommit({ author, email, message, parents, changedPaths, currentSource })
}

if (process.argv[2] === "--validate-existing-branch") {
  validateExistingBranch(process.argv[3], process.argv[4])
} else if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  validateCurrentDiff()
}

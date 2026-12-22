import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const isAllowedVersionPath = (path) =>
  path === "pnpm-lock.yaml" ||
  path === "pnpm-workspace.yaml" ||
  (/^(apps|packages|examples)\/.+\/(package\.json|CHANGELOG\.md)$/.test(path) &&
    !path.includes("/node_modules/")) ||
  path === ".changeset/ledger.yaml" ||
  /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(path)

export function validateChangedPaths(changed) {
  if (!changed.length) throw new Error("Version preparation produced no changed files.")
  const unexpected = changed.filter((path) => !isAllowedVersionPath(path))
  if (unexpected.length > 0) {
    throw new Error(`Version preparation changed paths outside the allowlist: ${unexpected.join(", ")}`)
  }
  return changed
}

function validateCurrentDiff() {
  validateChangedPaths(
    execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { encoding: "utf8" })
      .split("\n")
      .filter(Boolean)
      .map((line) => line.slice(3)),
  )
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  validateCurrentDiff()
}

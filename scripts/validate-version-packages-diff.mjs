import { execFileSync } from "node:child_process"

const changed = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], {
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean)
  .map((line) => line.slice(3))

const allowed = (path) =>
  path === "pnpm-lock.yaml" ||
  (/^(apps|packages|examples)\/.+\/(package\.json|CHANGELOG\.md)$/.test(path) &&
    !path.includes("/node_modules/")) ||
  /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(path)

const unexpected = changed.filter((path) => !allowed(path))
if (unexpected.length > 0) {
  console.error("::error::Changesets generated changes outside the version preparation allowlist:")
  for (const path of unexpected) console.error(`::error::${path}`)
  process.exit(1)
}

if (changed.length === 0) {
  console.error("::error::Changeset status reported work, but versioning changed no files.")
  process.exit(1)
}

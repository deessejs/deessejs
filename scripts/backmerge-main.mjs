import { execFileSync } from "node:child_process"

const run = (args, options = {}) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: [options.input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    ...options,
  }).trim()

export function planBackmerge({ staging, main, cwd }) {
  const result = run(["merge-tree", "--write-tree", staging, main], { cwd, stdio: ["ignore", "pipe", "pipe"] })
  const [tree] = result.split("\n")
  if (!/^[0-9a-f]{40,64}$/.test(tree ?? "")) throw new Error("git merge-tree did not return a tree")
  const stagingTree = run(["rev-parse", `${staging}^{tree}`], { cwd })
  return { tree, stagingTree, changed: tree !== stagingTree }
}

export function createBackmergeCommit({ staging, main, tree, cwd }) {
  return run([
    "-c", "user.name=github-actions[bot]", "-c", "user.email=github-actions[bot]@users.noreply.github.com",
    "commit-tree", tree, "-p", staging, "-p", main,
  ], { cwd, input: `chore: reconcile main ${main.slice(0, 12)} into staging\n\nBackmerge-Marker: ${staging} ${main}\n` })
}

export function getBackmergeMarker(message) {
  const marker = /^Backmerge-Marker: ([0-9a-f]{40,64}) ([0-9a-f]{40,64})$/m.exec(message)
  return marker === null ? null : { staging: marker[1], main: marker[2] }
}

export function isBotBackmergeCommit(message, parents, commitTree, cwd) {
  const marker = getBackmergeMarker(message)
  if (marker === null || parents !== `${marker.staging} ${marker.main}`) return false
  const expectedTree = run(["merge-tree", "--write-tree", marker.staging, marker.main], { cwd }).split("\n")[0]
  return expectedTree === commitTree
}

export function backmergePrDetails() {
  return {
    title: "ci: backmerge main hotfixes",
    body: "Automated RFC 040 section 5.3 reconciliation. This draft preserves main ancestry in staging. The source SHAs are recorded in the merge commit marker. No protected branch was written.\n\n<!-- backmerge-rfc040 -->",
  }
}

export function isOwnedBackmergePr(pr, { repository, branch, headSha }) {
  const details = backmergePrDetails()
  return pr?.user?.login === "github-actions[bot]" && pr.user.id === 41898282 &&
    pr?.head?.ref === branch && pr.head.sha === headSha && pr.head.repo?.full_name === repository &&
    pr?.base?.ref === "staging" && pr.base.repo?.full_name === repository &&
    pr.state === "open" && pr.draft === true && pr.auto_merge == null && pr.title === details.title && pr.body === details.body
}

export function selectExistingBackmergePr(prs) {
  if (!Array.isArray(prs)) throw new Error("GitHub PR lookup must return an array")
  if (prs.some((pr) => typeof pr?.state !== "string" || pr.state.toLowerCase() !== "open")) {
    throw new Error("A closed or merged PR uses the automation branch. Refusing to update that branch.")
  }
  if (prs.length > 1) throw new Error("Multiple open PRs use the automation branch")
  if (prs.length === 0) return ""
  if (!Number.isInteger(prs[0]?.number)) throw new Error("GitHub PR lookup returned an invalid PR number")
  return String(prs[0].number)
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  if (process.argv[2] === "--pr-details") {
    process.stdout.write(`${JSON.stringify(backmergePrDetails())}\n`)
    process.exit(0)
  }
  if (process.argv[2] === "--validate-existing") {
    process.exit(isBotBackmergeCommit(process.argv[3] ?? "", process.argv[4] ?? "", process.argv[5] ?? "") ? 0 : 1)
  }
  if (process.argv[2] === "--validate-pr") {
    const [json, repository, branch, headSha] = process.argv.slice(3)
    process.exit(isOwnedBackmergePr(JSON.parse(json ?? "null"), { repository, branch, headSha }) ? 0 : 1)
  }
  if (process.argv[2] === "--select-existing-pr") {
    const prs = JSON.parse(process.argv[3] ?? "null")
    process.stdout.write(`${selectExistingBackmergePr(prs)}\n`)
    process.exit(0)
  }
  const [staging, main] = process.argv.slice(2)
  if (!staging || !main) throw new Error("Usage: node scripts/backmerge-main.mjs <staging-sha> <main-sha>")
  const plan = planBackmerge({ staging, main })
  process.stdout.write(`${JSON.stringify(plan)}\n`)
  if (plan.changed) process.stdout.write(`${createBackmergeCommit({ staging, main, tree: plan.tree })}\n`)
}

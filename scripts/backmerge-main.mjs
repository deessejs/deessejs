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

export function isBotBackmergeCommit(message, parents, commitTree, cwd) {
  const marker = /^Backmerge-Marker: ([0-9a-f]{40,64}) ([0-9a-f]{40,64})$/m.exec(message)
  if (marker === null || parents !== `${marker[1]} ${marker[2]}`) return false
  const expectedTree = run(["merge-tree", "--write-tree", marker[1], marker[2]], { cwd }).split("\n")[0]
  return expectedTree === commitTree
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  if (process.argv[2] === "--validate-existing") {
    process.exit(isBotBackmergeCommit(process.argv[3] ?? "", process.argv[4] ?? "", process.argv[5] ?? "") ? 0 : 1)
  }
  const [staging, main] = process.argv.slice(2)
  if (!staging || !main) throw new Error("Usage: node scripts/backmerge-main.mjs <staging-sha> <main-sha>")
  const plan = planBackmerge({ staging, main })
  process.stdout.write(`${JSON.stringify(plan)}\n`)
  if (plan.changed) process.stdout.write(`${createBackmergeCommit({ staging, main, tree: plan.tree })}\n`)
}

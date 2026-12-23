import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import {
  backmergePrDetails,
  createBackmergeCommit,
  isBotBackmergeCommit,
  isOwnedBackmergePr,
  planBackmerge,
  selectExistingBackmergePr,
} from "./backmerge-main.mjs"

function repository(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "backmerge-test-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim()
  git("init", "-b", "staging")
  git("config", "user.name", "Test")
  git("config", "user.email", "test@example.com")
  const write = (name, value) => {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true })
    writeFileSync(path.join(dir, name), value)
  }
  const commit = (message) => {
    git("add", ".")
    git("commit", "-m", message)
    return git("rev-parse", "HEAD")
  }
  write("shared.txt", "base\n")
  const staging = commit("base")
  return { dir, git, write, commit, staging }
}

test("normal promotion with equivalent trees is a no-op", (t) => {
  const repo = repository(t)
  repo.git("branch", "main")
  const plan = planBackmerge({ staging: repo.staging, main: "main", cwd: repo.dir })
  assert.equal(plan.changed, false)
})

test("clean hotfix produces a merge commit that preserves main ancestry", (t) => {
  const repo = repository(t)
  repo.git("switch", "-c", "main")
  repo.write("hotfix.txt", "hotfix\n")
  const main = repo.commit("hotfix")
  const plan = planBackmerge({ staging: repo.staging, main, cwd: repo.dir })
  assert.equal(plan.changed, true)
  const merge = createBackmergeCommit({ staging: repo.staging, main, tree: plan.tree, cwd: repo.dir })
  const message = repo.git("show", "-s", "--format=%B", merge)
  const parents = repo.git("show", "-s", "--format=%P", merge)
  const tree = repo.git("rev-parse", `${merge}^{tree}`)
  assert.equal(repo.git("show", "-s", "--format=%P", merge), `${repo.staging} ${main}`)
  assert.equal(isBotBackmergeCommit(message, parents, tree, repo.dir), true)
})

test("conflicting edits fail before a backmerge commit is created", (t) => {
  const repo = repository(t)
  repo.git("switch", "-c", "main")
  repo.write("shared.txt", "main\n")
  const main = repo.commit("main edit")
  repo.git("switch", "staging")
  repo.write("shared.txt", "staging\n")
  const staging = repo.commit("staging edit")
  assert.throws(() => planBackmerge({ staging, main, cwd: repo.dir }))
})

test("human-edited bot branch tree fails even when marker and parents are preserved", (t) => {
  const repo = repository(t)
  repo.git("switch", "-c", "main")
  repo.write("hotfix.txt", "hotfix\n")
  const main = repo.commit("hotfix")
  const plan = planBackmerge({ staging: repo.staging, main, cwd: repo.dir })
  const merge = createBackmergeCommit({ staging: repo.staging, main, tree: plan.tree, cwd: repo.dir })
  const message = repo.git("show", "-s", "--format=%B", merge)
  const parents = repo.git("show", "-s", "--format=%P", merge)
  const helper = fileURLToPath(new URL("./backmerge-main.mjs", import.meta.url))
  assert.doesNotThrow(() => execFileSync(process.execPath, [helper, "--validate-existing", message, parents, plan.tree], { cwd: repo.dir }))
  repo.write("human-edit.txt", "unreviewed change\n")
  repo.git("add", ".")
  const editedTree = repo.git("write-tree")
  assert.equal(isBotBackmergeCommit(message, parents, editedTree, repo.dir), false)
  assert.throws(() => execFileSync(process.execPath, [helper, "--validate-existing", message, parents, editedTree], { cwd: repo.dir }))
})

test("uses the native GITHUB_TOKEN with only the backmerge job write permissions", () => {
  const workflow = readFileSync(".github/workflows/backmerge-main.yml", "utf8")
  const reconcileJob = workflow.match(/\n  reconcile:\n([\s\S]*?)(?=\n  [a-z][\w-]*:\n|$)/)?.[1]
  assert.ok(reconcileJob)
  assert.match(reconcileJob, /permissions:\n\s+contents:\s*write\n\s+pull-requests:\s*write/)
  assert.match(reconcileJob, /GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/)
  assert.doesNotMatch(workflow, /create-github-app-token|RELEASE_AUTOMATION_APP_(?:ID|PRIVATE_KEY)/)
  assert.doesNotMatch(workflow, /users\.getAuthenticated|\/user(?:\b|\?)/)
  assert.doesNotMatch(reconcileJob, /gh pr edit/)
  assert.match(workflow, /--draft/)
  assert.doesNotMatch(workflow, /gh pr merge|enable-auto-merge|auto-merge/)
})

test("only retains an unchanged draft PR owned by the verified native bot", () => {
  const headSha = "3".repeat(40)
  const repository = "deessejs/deessejs"
  const branch = "automation/backmerge-main"
  const details = backmergePrDetails()
  const pr = {
    user: { login: "github-actions[bot]", id: 41898282 },
    head: { ref: branch, sha: headSha, repo: { full_name: repository } },
    base: { ref: "staging", repo: { full_name: repository } },
    state: "open",
    draft: true,
    ...details,
  }
  const expected = { repository, branch, headSha }
  assert.equal(isOwnedBackmergePr(pr, expected), true)
  assert.equal(isOwnedBackmergePr({ ...pr, user: { login: "github-actions[bot]", id: 7 } }, expected), false)
  assert.equal(isOwnedBackmergePr({ ...pr, body: `${details.body}\nHuman edit` }, expected), false)
  assert.equal(isOwnedBackmergePr({ ...pr, state: "closed" }, expected), false)
  assert.equal(isOwnedBackmergePr({ ...pr, draft: false }, expected), false)
  assert.equal(isOwnedBackmergePr({ ...pr, auto_merge: {} }, expected), false)
})

test("workflow PR lookup rejects closed or merged PRs before the branch push", () => {
  const workflow = readFileSync(".github/workflows/backmerge-main.yml", "utf8")
  const lookup = workflow.indexOf('--state all --head "$BOT_BRANCH"')
  const push = workflow.indexOf("git push --force-with-lease")
  assert.ok(lookup >= 0 && lookup < push)
  assert.match(workflow, /--select-existing-pr \"\$pr_records\"/)

  const helper = fileURLToPath(new URL("./backmerge-main.mjs", import.meta.url))
  const select = (prs) => execFileSync(process.execPath, [helper, "--select-existing-pr", JSON.stringify(prs)], { encoding: "utf8" }).trim()
  assert.equal(select([]), "")
  assert.equal(select([{ number: 779, state: "OPEN" }]), "779")
  assert.throws(() => select([{ number: 779, state: "CLOSED" }]))
  assert.throws(() => select([{ number: 779, state: "MERGED" }]))
  assert.throws(() => select([{ number: 779, state: "OPEN" }, { number: 780, state: "OPEN" }]))
  assert.throws(() => selectExistingBackmergePr([{ number: 779, state: null }]))
})

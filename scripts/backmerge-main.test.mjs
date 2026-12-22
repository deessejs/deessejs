import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { createBackmergeCommit, isBotBackmergeCommit, planBackmerge } from "./backmerge-main.mjs"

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
  repo.write("human-edit.txt", "unreviewed change\n")
  repo.git("add", ".")
  const editedTree = repo.git("write-tree")
  assert.equal(isBotBackmergeCommit(message, parents, editedTree, repo.dir), false)
})

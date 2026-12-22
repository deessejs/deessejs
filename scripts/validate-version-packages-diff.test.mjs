import assert from "node:assert/strict"
import test from "node:test"
import {
  isAllowedVersionPath,
  validateGeneratedVersionCommit,
} from "./validate-version-packages-diff.mjs"

const source = "a".repeat(40)
const botCommit = {
  author: "github-actions[bot]",
  email: "github-actions[bot]@users.noreply.github.com",
  message: `chore: prepare package versions\n\nVersion-Packages-Source: ${source}\n`,
  parents: [source],
  changedPaths: ["apps/cli/package.json", ".changeset/used-intent.md"],
}

test("generated version commits must be bot-authored, single-parent, and source-marked", () => {
  assert.equal(validateGeneratedVersionCommit(botCommit), source)
  assert.throws(() =>
    validateGeneratedVersionCommit({ ...botCommit, author: "human" }),
  )
  assert.throws(() =>
    validateGeneratedVersionCommit({ ...botCommit, parents: [source, "b".repeat(40)] }),
  )
  assert.throws(() =>
    validateGeneratedVersionCommit({
      ...botCommit,
      message: "chore: prepare package versions",
    }),
  )
})

test("generated version commits reject paths that a human may have added", () => {
  assert.equal(isAllowedVersionPath("packages/core/package.json"), true)
  assert.equal(isAllowedVersionPath(".changeset/intent.md"), true)
  assert.equal(isAllowedVersionPath(".github/workflows/release.yml"), false)
  assert.throws(() =>
    validateGeneratedVersionCommit({
      ...botCommit,
      changedPaths: [...botCommit.changedPaths, "README.md"],
    }),
  )
})

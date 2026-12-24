import assert from "node:assert/strict"
import test from "node:test"
import { validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"

const sha = (digit) => digit.repeat(40)

function historyFixture({ secondTree = sha("c"), secondMessage } = {}) {
  const baseline = sha("1")
  const sourceOne = sha("2")
  const sourceTwo = sha("3")
  const first = sha("4")
  const second = sha("5")
  const currentSource = sha("6")
  const commits = new Map([
    [
      first,
      {
        sha: first,
        parents: [baseline, sourceOne],
        tree: sha("a"),
        message: `generated output\n\nVersion-Packages-Source: ${sourceOne}\n`,
      },
    ],
    [
      second,
      {
        sha: second,
        parents: [first, sourceTwo],
        tree: secondTree,
        message: secondMessage ?? `generated output\n\nVersion-Packages-Source: ${sourceTwo}\n`,
      },
    ],
  ])
  const ancestry = new Set([
    `${baseline}:${sourceOne}`,
    `${baseline}:${first}`,
    `${baseline}:${second}`,
    `${sourceOne}:${sourceTwo}`,
    `${sourceOne}:${first}`,
    `${sourceTwo}:${second}`,
    `${first}:${second}`,
    `${sourceTwo}:${currentSource}`,
    `${sourceOne}:${currentSource}`,
    `${baseline}:${sourceTwo}`,
    `${baseline}:${currentSource}`,
  ])
  const fixture = {
    baseline,
    currentSource,
    first,
    second,
    sourceOne,
    sourceTwo,
    commits,
    isAncestor: (ancestor, descendant) => ancestor === descendant || ancestry.has(`${ancestor}:${descendant}`),
    run: (overrides = {}) => {
      return validateVersionBranchHistory({
        baselineSha: baseline,
        headSha: second,
        currentSourceSha: currentSource,
        firstParentCommits: [first, second],
        readCommit: (commitSha) => commits.get(commitSha),
        isAncestor: fixture.isAncestor,
        reconstructTrees: (sourceSha) => (sourceSha === sourceOne ? [sha("a")] : [sha("b"), sha("c")]),
        ...overrides,
      })
    },
  }
  return fixture
}

test("accepts a complete canary output tree reconstructed from source", () => {
  const fixture = historyFixture({ secondTree: sha("b") })
  assert.deepEqual(fixture.run(), { commits: 2, headSha: fixture.second, latestSourceSha: fixture.sourceTwo })
})

test("accepts a complete graduated output tree reconstructed from source", () => {
  const fixture = historyFixture({ secondTree: sha("c") })
  assert.deepEqual(fixture.run(), { commits: 2, headSha: fixture.second, latestSourceSha: fixture.sourceTwo })
})

test("tree replay does not treat forged commit identity and metadata as actor provenance", () => {
  const fixture = historyFixture({
    secondTree: sha("c"),
    secondMessage: `generated output\n\nVersion-Packages-Source: ${sha("3")}\nVersion-Packages-Reconcile: forged\n`,
  })
  const commit = fixture.commits.get(fixture.second)
  commit.author = "github-actions[bot] <github-actions[bot]@users.noreply.github.com>"

  assert.deepEqual(fixture.run(), { commits: 2, headSha: fixture.second, latestSourceSha: fixture.sourceTwo })
})

test("rejects a forged bot identity, marker, and allowed-path version edit when the full tree differs", () => {
  const fixture = historyFixture({
    secondTree: sha("d"),
    secondMessage: `generated output\n\nVersion-Packages-Source: ${sha("3")}\nVersion-Packages-Bootstrap: ${sha("1")}\n`,
  })
  assert.throws(fixture.run, /does not match a complete pnpm release reconstruction/)
})

test("rejects an old generated tree that no longer reconstructs, even when the head is valid", () => {
  const fixture = historyFixture()
  const firstCommit = fixture.commits.get(fixture.first)
  firstCommit.tree = sha("d")
  assert.throws(fixture.run, /does not match a complete pnpm release reconstruction/)
})

test("accepts legacy single-parent graduation only when its source is ancestral and its tree reconstructs", () => {
  const fixture = historyFixture()
  const previous = fixture.commits.get(fixture.first)
  const oldGraduation = {
    sha: fixture.second,
    parents: [fixture.first],
    tree: sha("c"),
    message: `legacy lane graduation\n\nVersion-Packages-Source: ${fixture.sourceOne}\n`,
  }
  fixture.commits.set(fixture.second, oldGraduation)
  const ancestry = new Set([
    `${fixture.baseline}:${fixture.sourceOne}`,
    `${fixture.baseline}:${fixture.first}`,
    `${fixture.baseline}:${fixture.second}`,
    `${fixture.baseline}:${fixture.currentSource}`,
    `${fixture.sourceOne}:${fixture.first}`,
    `${fixture.sourceOne}:${fixture.currentSource}`,
  ])
  assert.deepEqual(
    validateVersionBranchHistory({
      baselineSha: fixture.baseline,
      headSha: fixture.second,
      currentSourceSha: fixture.currentSource,
      firstParentCommits: [fixture.first, fixture.second],
      readCommit: (commitSha) => fixture.commits.get(commitSha),
      isAncestor: (ancestor, descendant) =>
        ancestor === descendant ||
        ancestry.has(`${ancestor}:${descendant}`) ||
        (ancestor === fixture.first && descendant === fixture.second),
      reconstructTrees: (sourceSha) => (sourceSha === fixture.sourceOne ? [sha("a"), sha("c")] : []),
    }),
    { commits: 2, headSha: fixture.second, latestSourceSha: fixture.sourceOne },
  )
  assert.ok(previous)
})

test("rejects a forged source marker that is outside current staging ancestry", () => {
  const fixture = historyFixture()
  const old = fixture.commits.get(fixture.second)
  old.parents = [fixture.first]
  old.message = `generated output\n\nVersion-Packages-Source: ${sha("7")}\n`
  assert.throws(fixture.run, /does not descend from its claimed staging source/)
})

test("rejects a branch that has not appended a generated version commit after its staging anchor", () => {
  const fixture = historyFixture()
  assert.throws(
    () =>
      validateVersionBranchHistory({
        baselineSha: fixture.baseline,
        headSha: fixture.baseline,
        currentSourceSha: fixture.currentSource,
        firstParentCommits: [],
        readCommit: () => undefined,
        isAncestor: fixture.isAncestor,
        reconstructTrees: () => [],
      }),
    /has no generated version commit/,
  )
})

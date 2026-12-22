const fullSha = /^[0-9a-f]{40,64}$/
const sourceTrailer = /^Version-Packages-Source: ([0-9a-f]{40,64})$/m

function fail(message) {
  throw new Error(`Version branch tree guard failed: ${message}`)
}

export function validateVersionBranchHistory({
  baselineSha,
  headSha,
  currentSourceSha,
  firstParentCommits,
  readCommit,
  isAncestor,
  reconstructTrees,
}) {
  if (!fullSha.test(baselineSha ?? "")) fail("the reviewed branch baseline SHA is missing or malformed.")
  if (!fullSha.test(headSha ?? "")) fail("the observed branch head SHA is missing or malformed.")
  if (!fullSha.test(currentSourceSha ?? "")) fail("the current staging source SHA is missing or malformed.")
  if (headSha === baselineSha) fail("the branch is still at its reviewed baseline and requires explicit bootstrap.")
  if (!isAncestor(baselineSha, headSha)) fail("the branch does not descend from the reviewed baseline.")
  if (!isAncestor(baselineSha, currentSourceSha)) fail("the reviewed baseline is not an ancestor of the current staging source.")
  if (!firstParentCommits.length || firstParentCommits.at(-1) !== headSha) {
    fail("the complete first-parent history from the reviewed baseline is unavailable.")
  }

  let expectedFirstParent = baselineSha
  for (const commitSha of firstParentCommits) {
    if (!fullSha.test(commitSha)) fail("the branch history contains a malformed commit ID.")
    const commit = readCommit(commitSha)
    if (!commit || commitSha !== commit.sha || !fullSha.test(commit.tree ?? "")) {
      fail(`commit ${commitSha} could not be inspected completely.`)
    }
    if (commit.parents?.[0] !== expectedFirstParent) {
      fail(`commit ${commitSha} does not append to the previously verified branch head.`)
    }
    if (commit.parents.length > 2) fail(`commit ${commitSha} has an unexpected merge parent.`)

    const messageSource = commit.message.match(sourceTrailer)?.[1]
    let sourceSha
    if (commit.parents.length === 2) {
      sourceSha = commit.parents[1]
      if (!fullSha.test(sourceSha)) fail(`commit ${commitSha} has a malformed staging source parent.`)
      if (messageSource && messageSource !== sourceSha) {
        fail(`commit ${commitSha} has a source trailer that disagrees with its staging source parent.`)
      }
    } else {
      // Older pnpm lane-graduation commits can have one parent when their
      // staging source is already reachable from the version branch. The
      // trailer only locates a candidate source. The complete regenerated
      // tree below is the proof; the trailer itself is never trusted.
      sourceSha = messageSource
      if (!sourceSha) fail(`single-parent commit ${commitSha} has no verifiable staging source candidate.`)
      if (!isAncestor(sourceSha, commit.parents[0])) {
        fail(`single-parent commit ${commitSha} does not descend from its claimed staging source.`)
      }
    }

    if (!isAncestor(baselineSha, sourceSha) || !isAncestor(sourceSha, currentSourceSha)) {
      fail(`commit ${commitSha} does not reference a staging source on the current source history.`)
    }

    const candidateTrees = reconstructTrees(sourceSha)
    if (!Array.isArray(candidateTrees) || candidateTrees.length === 0 || !candidateTrees.includes(commit.tree)) {
      fail(`commit ${commitSha} tree ${commit.tree} does not match a complete pnpm release reconstruction from ${sourceSha}.`)
    }
    expectedFirstParent = commitSha
  }

  return { commits: firstParentCommits.length, headSha }
}

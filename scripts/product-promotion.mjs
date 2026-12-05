const intentStart = "<!-- release-intent:start -->"
const intentEnd = "<!-- release-intent:end -->"
const fields = [
  "Release intent",
  "Product version",
  "Roadmap milestone",
  "Editorial draft",
]
const draftDirectory = "packages/content/src/release-drafts/"

function readIntent(body) {
  const start = body.indexOf(intentStart)
  const end = body.indexOf(intentEnd)
  if (
    start === -1 ||
    end === -1 ||
    body.indexOf(intentStart, start + intentStart.length) !== -1 ||
    body.indexOf(intentEnd, end + intentEnd.length) !== -1 ||
    end < start
  ) {
    throw new Error("PR body must contain one complete release-intent block.")
  }

  const block = body.slice(start + intentStart.length, end)
  const values = new Map()
  for (const line of block.split(/\r?\n/)) {
    if (!line.trim()) continue
    const match = /^([A-Za-z ]+):[ \t]*(.*)$/.exec(line)
    if (!match) throw new Error(`Unrecognized release-intent line: ${line}`)
    const [, key, value] = match
    if (!fields.includes(key)) throw new Error(`Unknown release-intent field: ${key}`)
    if (values.has(key)) throw new Error(`Ambiguous release-intent field: ${key}`)
    if (!value) throw new Error(`Missing value for release-intent field: ${key}`)
    values.set(key, value)
  }

  for (const field of fields) {
    if (!values.has(field)) throw new Error(`Missing release-intent field: ${field}`)
  }
  return Object.fromEntries(values)
}

function frontmatterFields(content, path) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)
  if (!match) throw new Error(`${path} is missing YAML frontmatter.`)
  const result = new Map()
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^(version|milestone):[ \t]*(.*)$/.exec(line)
    if (!field) continue
    const [, key, value] = field
    if (result.has(key)) throw new Error(`${path} has ambiguous ${key} metadata.`)
    result.set(key, value.trim().replace(/^(?:"(.*)"|'(.*)')$/, "$1$2"))
  }
  return result
}

function semver(value) {
  return /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value)
}

export function validatePromotion({ body, drafts, publishedReleases, changedPublicReleasePaths = [] }) {
  const intent = readIntent(body)

  if (changedPublicReleasePaths.length > 0) {
    throw new Error(
      `Public release content cannot change in a promotion PR: ${changedPublicReleasePaths.join(", ")}.`
    )
  }

  if (intent["Release intent"] === "deploy-only") {
    for (const field of fields.slice(1)) {
      if (intent[field] !== "none") {
        throw new Error(`Deploy-only intent requires ${field}: none.`)
      }
    }
    return { type: "deploy-only" }
  }

  if (intent["Release intent"] !== "product-release") {
    throw new Error("Release intent must be deploy-only or product-release.")
  }

  const version = intent["Product version"]
  const milestone = intent["Roadmap milestone"]
  const draftPath = intent["Editorial draft"]
  if (!semver(version)) throw new Error("Product version must use MAJOR.MINOR.PATCH SemVer.")
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(milestone)) {
    throw new Error("Roadmap milestone must be an agreed lowercase identifier.")
  }

  const expectedPath = `${draftDirectory}${version}.mdx`
  if (draftPath !== expectedPath) {
    throw new Error(`Editorial draft must be ${expectedPath}.`)
  }

  const matchingDrafts = drafts.filter(({ content, path }) => {
    const metadata = frontmatterFields(content, path)
    return metadata.get("version") === version
  })
  if (matchingDrafts.length !== 1) {
    throw new Error(`Expected one editorial draft for ${version}, found ${matchingDrafts.length}.`)
  }

  const draft = matchingDrafts[0]
  if (draft.path !== expectedPath) {
    throw new Error(`Editorial draft for ${version} is stale or at the wrong path: ${draft.path}.`)
  }
  const draftMetadata = frontmatterFields(draft.content, draft.path)
  if (draftMetadata.get("milestone") !== milestone) {
    throw new Error("Roadmap milestone does not match the editorial draft metadata.")
  }

  const publishedVersions = publishedReleases.flatMap(({ content, path }) => {
    const versionInFile = frontmatterFields(content, path).get("version")
    return versionInFile ? [versionInFile] : []
  })
  if (publishedVersions.includes(version)) {
    throw new Error(`Product version ${version} already exists in the public release collection.`)
  }

  return { type: "product-release", version, milestone, draftPath }
}

export { draftDirectory }

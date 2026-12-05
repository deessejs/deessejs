import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { draftDirectory, validatePromotion } from "./product-promotion.mjs"

async function readMarkdownDirectory(root, directory) {
  const physicalDirectory = join(root, directory)
  let names
  try {
    names = await readdir(physicalDirectory)
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  return Promise.all(
    names.filter((name) => name.endsWith(".mdx")).map(async (name) => {
      const path = `${directory}/${name}`
      return { path, content: await readFile(join(physicalDirectory, name), "utf8") }
    })
  )
}

const baseRef = process.env.BASE_REF
if (baseRef !== "main") {
  console.log("Not a main promotion. The staging run executes fixture validation only.")
  process.exit(0)
}

const headDirectory = process.env.PR_HEAD_DIR ?? "."
const releaseDirectory = "packages/content/src/releases"
const drafts = await readMarkdownDirectory(headDirectory, draftDirectory)
const publishedReleases = await readMarkdownDirectory(headDirectory, releaseDirectory)
const baseReleases = await readMarkdownDirectory(".", releaseDirectory)
const baseByPath = new Map(baseReleases.map(({ path, content }) => [path, content]))
const changedPublicReleasePaths = publishedReleases
  .filter(({ path, content }) => baseByPath.get(path) !== content)
  .map(({ path }) => path)
  .concat(baseReleases.filter(({ path }) => !publishedReleases.some((release) => release.path === path)).map(({ path }) => path))
const result = validatePromotion({
  body: process.env.PR_BODY ?? "",
  drafts,
  publishedReleases,
  changedPublicReleasePaths,
})
console.log(`Valid ${result.type} promotion intent.`)

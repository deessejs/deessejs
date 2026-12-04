import { readdir, readFile } from "node:fs/promises"
import { basename, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const appDirectory = resolve(fileURLToPath(new URL(".", import.meta.url)), "..")
const repositoryDirectory = resolve(appDirectory, "../..")
const generated = await import("../.content-collections/generated/index.js")
const manifest = JSON.parse(
  await readFile(join(appDirectory, ".next/prerender-manifest.json"), "utf8")
)

function parseFrontmatter(source) {
  const block = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1]
  if (!block) return new Map()

  return new Map(
    block.split(/\r?\n/).flatMap((line) => {
      const separator = line.indexOf(":")
      if (separator < 1) return []
      const key = line.slice(0, separator).trim()
      if (!/^[\w-]+$/.test(key)) return []
      let value = line.slice(separator + 1).trim()
      const quote = value[0]
      if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
        value = value.slice(1, -1)
      }
      return [[key, value]]
    })
  )
}

async function sourceSlugs(directory, extension, excluded) {
  const files = await readdir(directory, { withFileTypes: true })
  const contentFiles = files.filter(
    (file) => file.isFile() && file.name.endsWith(extension)
  )
  const slugs = await Promise.all(
    contentFiles.map(async (file) => {
      const source = await readFile(join(directory, file.name), "utf8")
      return excluded(parseFrontmatter(source))
        ? null
        : basename(file.name, extension)
    })
  )

  return slugs.filter((slug) => slug !== null).sort()
}

function expectSameSlugs(name, expected, documents, documentKey = "slug") {
  const actual = documents.map((document) => document[documentKey]).sort()
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `[content-collections] ${name}: expected source slugs ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    )
  }
  return actual
}

function expectSlugRoutes(name, routeBase, slugs) {
  const missing = slugs.filter(
    (slug) => !Object.hasOwn(manifest.routes, `${routeBase}/${slug}`)
  )
  if (missing.length > 0) {
    throw new Error(
      `[content-collections] ${name}: missing prerendered routes ${JSON.stringify(missing)}`
    )
  }
}

const noDraft = (fields) => fields.get("draft") === "true"
const noFutureSchedule = (fields) => {
  const scheduled = fields.get("scheduled")
  return Boolean(scheduled && Date.parse(scheduled) > Date.now())
}
const notPublished = (fields) => noDraft(fields) || noFutureSchedule(fields)
const knowledgeBaseGuideNotPublished = (fields) => noDraft(fields)

const collections = [
  {
    name: "authors",
    directory: join(repositoryDirectory, "packages/content/src/authors"),
    extension: ".md",
    routeBase: "/blog/author",
    documentKey: "handle",
    documents: generated.allAuthors,
    excluded: () => false,
  },
  {
    name: "posts",
    directory: join(repositoryDirectory, "packages/content/src/posts"),
    routeBase: "/blog",
    documents: generated.allPosts,
    excluded: notPublished,
  },
  {
    name: "releases",
    directory: join(repositoryDirectory, "packages/content/src/releases"),
    routeBase: "/changelog",
    documents: generated.allReleases,
    excluded: () => false,
  },
  {
    name: "kbGuides",
    directory: join(appDirectory, "content/knowledge-base/guides"),
    routeBase: "/knowledge-base/guides",
    documents: generated.allKbGuides,
    excluded: knowledgeBaseGuideNotPublished,
  },
  {
    name: "kbTopics",
    directory: join(appDirectory, "content/knowledge-base/topics"),
    routeBase: "/knowledge-base/topics",
    documents: generated.allKbTopics,
    excluded: () => false,
  },
]

const collectionCounts = await Promise.all(
  collections.map(async (collection) => {
    const expected = await sourceSlugs(
      collection.directory,
      collection.extension ?? ".mdx",
      collection.excluded
    )
    const actual = expectSameSlugs(
      collection.name,
      expected,
      collection.documents,
      collection.documentKey
    )
    expectSlugRoutes(collection.name, collection.routeBase, actual)
    return { name: collection.name, sources: expected.length, generated: actual.length }
  })
)

for (const counts of collectionCounts) {
  console.info(
    `[content-collections] ${counts.name}: sources=${counts.sources}, generated=${counts.generated}, prerendered=${counts.generated}`
  )
}

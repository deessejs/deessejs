import { readdir } from "node:fs/promises"
import { basename, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { EventEmitter } from "node:events"
import { createBuilder } from "@content-collections/core"

const appDirectory = process.cwd()
const repositoryDirectory = resolve(appDirectory, "../..")
const collections = [
  { name: "posts", directory: "../../packages/content/src/posts" },
  { name: "releases", directory: "../../packages/content/src/releases" },
]

function sourcePath(path) {
  return relative(repositoryDirectory, resolve(appDirectory, path))
}

function collectionName(path) {
  const source = sourcePath(path)
  if (source.startsWith("packages/content/src/posts/")) return "posts"
  if (source.startsWith("packages/content/src/releases/")) return "releases"
  return "other"
}

function report(name, path, category) {
  if (name !== "posts" && name !== "releases") return
  console.info(
    `[content-collections] diagnostic collection=${name} source=${sourcePath(path)} category=${category}`
  )
}

const emitter = new EventEmitter()
emitter.on("collector:parse-error", (event) => {
  report(collectionName(event.filePath), event.filePath, "parse")
})
emitter.on("collector:read-error", (event) => {
  report(collectionName(event.filePath), event.filePath, "read")
})
emitter.on("transformer:validation-error", (event) => {
  report(
    event.collection.name,
    join(event.collection.directory, event.file.path),
    "validation"
  )
})
emitter.on("transformer:document-skipped", (event) => {
  report(event.collection.name, event.filePath, "skip")
})
emitter.on("transformer:result-error", (event) => {
  report(
    event.collection.name,
    join(event.collection.directory, event.document._meta.filePath),
    "validation"
  )
})
emitter.on("transformer:error", (event) => {
  report(event.collection.name, event.collection.directory, "transform")
  process.exitCode = 1
})

const sourceSlugs = new Map()
for (const collection of collections) {
  const directory = join(appDirectory, collection.directory)
  const files = await readdir(directory, { withFileTypes: true })
  const slugs = files
    .filter((file) => file.isFile() && file.name.endsWith(".mdx"))
    .map((file) => basename(file.name, ".mdx"))
    .sort()
  sourceSlugs.set(collection.name, slugs)
  for (const slug of slugs) {
    report(collection.name, join(directory, `${slug}.mdx`), "input")
  }
}

const builder = await createBuilder("content-collections.ts", undefined, emitter)
await builder.build()

const generatedUrl = pathToFileURL(
  join(appDirectory, ".content-collections/generated/index.js")
)
generatedUrl.searchParams.set("diagnostic", String(Date.now()))
const generated = await import(generatedUrl.href)
const generatedSlugs = new Map([
  ["posts", new Set(generated.allPosts.map((post) => post.slug))],
  ["releases", new Set(generated.allReleases.map((release) => release.slug))],
])

for (const collection of collections) {
  for (const slug of sourceSlugs.get(collection.name) ?? []) {
    if (generatedSlugs.get(collection.name)?.has(slug)) continue
    report(
      collection.name,
      join(collection.directory, `${slug}.mdx`),
      "missing-output"
    )
  }
}

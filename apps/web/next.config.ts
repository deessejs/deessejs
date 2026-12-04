import type { NextConfig } from "next"
import { createBuilder } from "@content-collections/core"
import { relative, resolve, dirname, join } from "node:path"
import { EventEmitter } from "node:events"
import { createRequire } from "node:module"
import { readdir } from "node:fs/promises"
import { API_BASE_PATH } from "@workspace/api/base-path"
import { apiBaseUrl } from "./src/lib/preview-urls"

const apiUrl = new URL(
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001"
)
const apiImageProtocol =
  apiUrl.protocol === "http:"
    ? "http"
    : apiUrl.protocol === "https:"
      ? "https"
      : null

if (!apiImageProtocol) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL must use HTTP or HTTPS")
}

const repositoryDirectory = resolve(process.cwd(), "../..")
const configPath = resolve(process.cwd(), "content-collections.ts")
const appDirectory = dirname(configPath)
const requireFromApp = createRequire(import.meta.url)
const coreRequire = createRequire(
  requireFromApp.resolve("@content-collections/core/package.json")
)
const { glob } = coreRequire("tinyglobby")

function contentSourcePath(filePath: string): string {
  return relative(repositoryDirectory, resolve(process.cwd(), filePath))
}

type CollectionDiagnosticEvent = {
  collection: { name: string; directory: string }
  filePath?: string
  file?: { path: string }
  document?: { _meta: { filePath: string } }
}

function diagnosticEvent(event: unknown): CollectionDiagnosticEvent {
  return event as CollectionDiagnosticEvent
}

function collectionNameForPath(filePath: string): string {
  const source = contentSourcePath(filePath)
  if (source.startsWith("packages/content/src/posts/")) return "posts"
  if (source.startsWith("packages/content/src/releases/")) return "releases"
  if (source.startsWith("packages/content/src/authors/")) return "authors"
  return "knowledge-base"
}

function withContentCollectionDiagnostics(_config: NextConfig) {
  const [command] = process.argv.slice(2).filter((arg) => !arg.startsWith("-"))
  const shouldBuild = ["build", "typegen"].includes(command ?? "")
  const shouldWatch = !command && process.env.NODE_ENV === "development"

  return async (nextConfig: NextConfig = {}) => {
    if (shouldBuild || shouldWatch) {
      const emitter = new EventEmitter()
      emitter.on("collector:parse-error", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${collectionNameForPath(event.filePath ?? "")} source=${contentSourcePath(event.filePath ?? "")} category=parse`
        )
      })
      emitter.on("collector:read-error", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${collectionNameForPath(event.filePath ?? "")} source=${contentSourcePath(event.filePath ?? "")} category=read`
        )
      })
      emitter.on("transformer:validation-error", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${event.collection.name} source=${contentSourcePath(join(event.collection.directory, event.file?.path ?? ""))} category=validation`
        )
      })
      emitter.on("transformer:document-skipped", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${event.collection.name} source=${contentSourcePath(event.filePath ?? "")} category=skip`
        )
      })
      emitter.on("transformer:result-error", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${event.collection.name} source=${contentSourcePath(join(event.collection.directory, event.document?._meta.filePath ?? ""))} category=validation`
        )
      })
      emitter.on("transformer:error", (rawEvent: unknown) => {
        const event = diagnosticEvent(rawEvent)
        console.error(
          `[content-collections] diagnostic collection=${event.collection.name} source=${contentSourcePath(event.collection.directory)} category=transform`
        )
        process.exitCode = 1
      })
      const inputs = [
        { name: "posts", directory: "../../packages/content/src/posts" },
        { name: "releases", directory: "../../packages/content/src/releases" },
      ]
      for (const input of inputs) {
        const directory = join(appDirectory, input.directory)
        const [matched, files] = await Promise.all([
          glob("*.mdx", { cwd: directory, onlyFiles: true }),
          readdir(directory),
        ])
        const matchedSet = new Set(matched)
        for (const file of matched) {
          console.info(
            `[content-collections] collector-input collection=${input.name} source=${contentSourcePath(join(directory, file))} matched=true`
          )
        }
        for (const file of files.filter((name) => name.endsWith(".mdx"))) {
          if (matchedSet.has(file)) continue
          console.error(
            `[content-collections] diagnostic collection=${input.name} source=${contentSourcePath(join(directory, file))} category=not matched`
          )
        }
      }

      const builder = await createBuilder(configPath, undefined, emitter as never)
      await builder.build()
      if (shouldWatch) await builder.watch()
    }

    return nextConfig
  }
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/r/:path*", destination: new URL(`${API_BASE_PATH}/r/:path*`, apiBaseUrl).toString() },
      { source: "/blog/feed.xml", destination: new URL(`${API_BASE_PATH}/blog/feed.xml`, apiBaseUrl).toString() },
      { source: "/changelog/feed.xml", destination: new URL(`${API_BASE_PATH}/changelog/feed.xml`, apiBaseUrl).toString() },
      { source: "/api/blog/posts", destination: new URL(`${API_BASE_PATH}/blog/posts`, apiBaseUrl).toString() },
    ]
  },
  transpilePackages: ["@workspace/ui", "@workspace/content"],
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  serverExternalPackages: ["shiki"],
  images: {
    // Covers are external URLs (Unsplash, Cloudinary, etc.) — restrict to
    // domains you actually use. See https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
      {
        protocol: apiImageProtocol,
        hostname: apiUrl.hostname,
        port: apiUrl.port,
        pathname: "/api/v1/images/**",
      },
      // Vercel avatar endpoint. The session-aware header uses this
      // for the user avatar — same universal fallback that
      // apps/app/components/sidebars/nav-user.tsx uses. The avatar
      // endpoint serves a deterministic SVG for any email, so the
      // marketing site does not need to allowlist each OAuth
      // provider's avatar host individually.
      {
        protocol: "https",
        hostname: "vercel.com",
        pathname: "/api/www/avatar",
      },
    ],
    // Vercel's avatar endpoint returns SVG. The remotePatterns
    // allowlist already restricts to vercel.com/api/www/avatar, so
    // this is safe — same rationale as apps/app/next.config.ts.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // On networks where DNS64/NAT64 resolves external hostnames to
    // private IPv6 ranges, Next.js's SSRF guard incorrectly rejects
    // the optimization request. remotePatterns is locked to
    // vercel.com/api/www/avatar, so allowing local-IP resolution
    // is safe — same trade-off as apps/app.
    dangerouslyAllowLocalIP: true,
  },
  async redirects() {
    return [
      // The footer links to /privacy-policy for human readability; the
      // canonical page lives at /privacy. Forward permanently.
      {
        source: "/privacy-policy",
        destination: "/privacy",
        permanent: true,
      },
    ]
  },
}

export default withContentCollectionDiagnostics(nextConfig)

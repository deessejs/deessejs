import { createReadStream, existsSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import path from "node:path"
import { chromium } from "@playwright/test"

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
}

// Local paths that carry API or auth traffic. The static server answers 404 for them, and a request is still reported.
const REAL_TRAFFIC_PREFIXES = ["/api/", "/rpc"]

// Loads every story and docs page of a built Storybook in Chromium and reports each network request that is not a
// local static asset. Non-local requests are aborted, so nothing leaves the machine. Returns the violations.
export async function checkStorybookRuntime({ staticDir, apiBaseUrl }) {
  const apiOrigin = new URL(apiBaseUrl).origin
  const pages = readStoryPages(staticDir)
  const server = await serveStatic(staticDir)
  const localOrigin = `http://127.0.0.1:${server.address().port}`
  const violations = []
  let current = "index"

  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.route("**/*", async (route) => {
      const reason = classifyRequest(
        route.request().url(),
        localOrigin,
        apiOrigin
      )
      if (reason) {
        violations.push({ page: current, url: route.request().url(), reason })
        await route.abort()
        return
      }
      await route.continue()
    })

    for (const pagePath of pages) {
      current = pagePath
      await page.goto(`${localOrigin}/${pagePath}`, {
        waitUntil: "networkidle",
      })
    }
  } finally {
    await browser.close()
    server.close()
  }

  return violations
}

function readStoryPages(staticDir) {
  const indexPath = path.join(staticDir, "index.json")
  if (!existsSync(indexPath)) {
    throw new Error(
      `The Storybook story index was not found at ${indexPath}. Build Storybook first.`
    )
  }
  const { entries = {} } = JSON.parse(readFileSync(indexPath, "utf8"))
  return Object.values(entries).flatMap((entry) => {
    if (entry.type === "story")
      return [`iframe.html?id=${entry.id}&viewMode=story`]
    if (entry.type === "docs")
      return [`iframe.html?id=${entry.id}&viewMode=docs`]
    return []
  })
}

function classifyRequest(url, localOrigin, apiOrigin) {
  const parsed = new URL(url)
  // Inline data and blob URLs never leave the page.
  if (parsed.protocol === "data:" || parsed.protocol === "blob:") return null

  const isRealPath = REAL_TRAFFIC_PREFIXES.some((prefix) =>
    parsed.pathname.startsWith(prefix)
  )
  if (parsed.origin === apiOrigin || isRealPath)
    return "real API or auth request"
  if (parsed.origin === localOrigin) return null
  return "external request"
}

function serveStatic(root) {
  return new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      const { pathname } = new URL(request.url, "http://localhost")
      const file = path.join(root, pathname === "/" ? "index.html" : pathname)
      if (!file.startsWith(`${root}${path.sep}`) || !isFile(file)) {
        response.writeHead(404)
        response.end()
        return
      }
      response.writeHead(200, {
        "content-type":
          CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
      })
      createReadStream(file).pipe(response)
    })
    server.on("error", reject)
    server.listen(0, "127.0.0.1", () => resolve(server))
  })
}

function isFile(candidate) {
  return existsSync(candidate) && statSync(candidate).isFile()
}

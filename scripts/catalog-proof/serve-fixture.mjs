// Test-only: serves the built API host for the CLI catalog proof workflow
// (.github/workflows/cli-catalog-proof.yml). It runs against the disposable
// Postgres that CI provisions. It is never deployed and no app imports it.
import { createServer } from "node:http"
import { apiHost } from "../../packages/api/dist/host.js"

const port = Number(process.env.CATALOG_FIXTURE_PORT ?? "3100")

const toRequest = async (req) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const hasBody = chunks.length > 0
  return new Request(new URL(req.url ?? "/", `http://127.0.0.1:${port}`), {
    method: req.method,
    headers: req.headers,
    body: hasBody ? Buffer.concat(chunks) : undefined,
  })
}

const server = createServer(async (req, res) => {
  try {
    const response = await apiHost.fetch(await toRequest(req))
    res.statusCode = response.status
    for (const [name, value] of response.headers) {
      if (name !== "set-cookie") res.setHeader(name, value)
    }
    const cookies = response.headers.getSetCookie()
    if (cookies.length > 0) res.setHeader("set-cookie", cookies)
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error("catalog fixture request failed:", error)
    res.statusCode = 500
    res.end()
  }
})

server.listen(port, "127.0.0.1", () => {
  console.log(`catalog fixture API listening on http://127.0.0.1:${port}`)
})

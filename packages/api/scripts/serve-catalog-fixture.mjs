// Test-only: serves the built API host for the CLI catalog proof workflow
// (.github/workflows/cli-catalog-proof.yml). It runs against the disposable
// Postgres that CI provisions and is never deployed or imported by an app.
import { serve } from "@hono/node-server"
import { apiHost } from "../dist/host.js"

const port = Number(process.env.CATALOG_FIXTURE_PORT ?? "3100")

serve({ fetch: apiHost.fetch, port, hostname: "127.0.0.1" }, (info) => {
  console.log(`catalog fixture API listening on http://127.0.0.1:${info.port}`)
})

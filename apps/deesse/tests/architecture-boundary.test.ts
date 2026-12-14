import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const repositoryRoot = resolve(fileURLToPath(new URL("../../../", import.meta.url)))

describe("admin integration ownership", () => {
  it("keeps Admin opt-in through the real Deesse plugin and the UI ownership app-side", async () => {
    const files = ["packages/deesse/src/index.ts", "apps/deesse/src/runtime.ts", "apps/deesse/src/types.ts"]
    const sources = await Promise.all(files.map((file) => readFile(resolve(repositoryRoot, file), "utf8")))

    expect(sources[0]).toMatch(/\{\s*admin as deesseAdmin\s*\} from "deesse\/plugins\/admin"/)
    expect(sources[0]).toMatch(/deesseAdmin\(\{ defaultRole: "user", adminRoles: \["admin"\] \}\)/)
    expect(sources[0]).toMatch(/organization\(createOrganizationOptions\(\)\)/)
    expect(sources[0]).toMatch(/database:\s*drizzleAdapter\(db,\s*\{\s*schema\s*\}\)/)
    expect(sources[0]).not.toMatch(/get\s+(?:database|auth|publicOrigin|plugins)\s*\(/)
    expect(sources[0]).not.toContain("createDatabaseAdapter")
    expect(sources[0]).not.toContain("publicOrigin:")
    expect(sources[2]).not.toMatch(/auth\.capabilities|admin\?:/)
    expect(sources[1]).not.toMatch(/betterAuthAdmin|admin\(/)

    const internalFiles = await readFile(resolve(repositoryRoot, "apps/deesse/src/internal/authorization/admin-access.ts"), "utf8").catch(() => null)
    expect(internalFiles).toBeNull()
  })

  it("keeps the Deesse core and server-only Blog export free of UI runtime imports", async () => {
    const files = [
      "apps/deesse/src/index.ts",
      "apps/deesse/src/plugins/blog/index.ts",
      "apps/deesse/src/plugins/blog/api.ts",
      "apps/deesse/src/runtime.ts",
    ]
    const sources = await Promise.all(files.map((file) => readFile(resolve(repositoryRoot, file), "utf8")))
    expect(sources.join("\n")).not.toMatch(/from ["'](?:react|react-dom|next\/|@deessejs\/ui)/)

    const manifest = JSON.parse(await readFile(resolve(repositoryRoot, "apps/deesse/package.json"), "utf8"))
    for (const peer of ["react", "react-dom", "next", "@deessejs/ui"]) {
      expect(manifest.peerDependenciesMeta[peer]?.optional).toBe(true)
    }
    expect(manifest.exports["./plugins/admin"]).toBeDefined()
    expect(manifest.exports["./plugins/admin/next"]).toBeDefined()
    expect(manifest.exports["./plugins/blog/admin"]).toBeDefined()
    expect(manifest.exports["./plugins/admin/styles.css"]).toBeDefined()
  })

  it("keeps the ordinary posts plugin independent from the Admin plugin", async () => {
    const postsPlugin = await readFile(
      resolve(repositoryRoot, "examples/next-shadcn-monorepo/apps/web/plugins/posts.ts"),
      "utf8",
    )

    expect(postsPlugin).not.toMatch(/deesse\/plugins\/admin|adminPage|requires:\s*\[[^\]]*admin/i)
  })
})

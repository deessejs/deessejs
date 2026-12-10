import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const root = new URL("../src/shadcn-registry/", import.meta.url)

test("generated registry sources match their canonical TSX specimens", async () => {
  await promisify(execFile)("node", ["scripts/generate-specimen-sources.mjs"], {
    cwd: new URL("../", import.meta.url),
  })
  const generated = await readFile(
    new URL("generated-specimen-sources.ts", root),
    "utf8",
  )
  for (const [exportName, path] of [
    ["buttonShowcaseSource", "specimens/button-showcase.tsx"],
    ["heroSectionSource", "specimens/hero-section.tsx"],
  ]) {
    const source = await readFile(new URL(path, root), "utf8")
    assert.ok(generated.includes(`export const ${exportName} = ${JSON.stringify(source)}`))
    assert.match(source, /from "@workspace\/ui\/components\/button"/)
  }
  const [componentItem, sectionItem] = await Promise.all([
    readFile(new URL("../src/shadcn-registry/items/button-showcase.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/shadcn-registry/items/hero-section.ts", import.meta.url), "utf8"),
  ])
  assert.match(componentItem, /registryDependencies: \["button"\]/)
  assert.match(sectionItem, /registryDependencies: \["button"\]/)
})

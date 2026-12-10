import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import test from "node:test"

const root = new URL("../src/shadcn-registry/", import.meta.url)

test("generated registry sources match their canonical TSX specimens", async () => {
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
  }
})

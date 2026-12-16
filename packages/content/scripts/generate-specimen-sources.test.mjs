import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const root = new URL("../src/shadcn-registry/", import.meta.url)
const dist = new URL("../dist/shadcn-registry/", import.meta.url)

test("generated registry sources match their canonical TSX specimens", async () => {
  await promisify(execFile)("node", ["scripts/generate-specimen-sources.mjs"], {
    cwd: new URL("../", import.meta.url),
  })
  const generated = await readFile(
    new URL("generated-specimen-sources.ts", root),
    "utf8",
  )
  const catalogue = new URL("../../../apps/web/src/components/catalog/static-specimens/", import.meta.url)
  for (const [exportName, url, needsButton] of [
    ["buttonShowcaseSource", new URL("button-showcase.tsx", catalogue), true],
    ["heroSectionSource", new URL("hero-section.tsx", catalogue), true],
    ["gtggSource", new URL("specimens/gtgg.tsx", root), false],
  ]) {
    const source = await readFile(url, "utf8")
    assert.ok(generated.includes(`export const ${exportName} = ${JSON.stringify(source)}`))
    if (needsButton) assert.match(source, /from "@workspace\/ui\/components\/button"/)
  }
  const [componentItem, sectionItem] = await Promise.all([
    readFile(new URL("../src/shadcn-registry/items/button-showcase.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/shadcn-registry/items/hero-section.ts", import.meta.url), "utf8"),
  ])
  assert.match(componentItem, /registryDependencies: \["button"\]/)
  assert.match(sectionItem, /registryDependencies: \["button"\]/)
})

test("experimental specimens stay outside the public registry index", async () => {
  const [{ CATALOGUE }, { ITEMS }, { EXPERIMENTAL_ITEMS }, { isShipped }] =
    await Promise.all([
      import(new URL("catalogue.js", dist)),
      import(new URL("items.js", dist)),
      import(new URL("experimental.js", dist)),
      import(new URL("is-shipped.js", dist)),
    ])

  assert.deepEqual(CATALOGUE.items.map((item) => item.name), ["button", "input", "badge", "gtgg"])
  assert.deepEqual(Object.keys(ITEMS.components), ["button", "input", "badge", "gtgg"])
  assert.deepEqual(Object.keys(ITEMS.blocks), [])
  assert.equal(isShipped("button"), true)
  assert.equal(isShipped("button-showcase"), false)
  assert.equal(EXPERIMENTAL_ITEMS.components["button-showcase"].registryDependencies[0], "button")
  assert.equal(EXPERIMENTAL_ITEMS.blocks["hero-centered"].files[0].content.includes("@/components/ui/button"), true)
})

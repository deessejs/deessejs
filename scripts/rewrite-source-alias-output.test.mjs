import assert from "node:assert/strict"
import { join } from "node:path"
import { describe, it } from "node:test"
import { rewriteSourceAliases } from "./rewrite-source-alias-output.mjs"

const outputRoot = "/pkg/dist"
const file = join(outputRoot, "a", "b.js")

const rewrite = (source) => rewriteSourceAliases(source, file, outputRoot)

describe("rewriteSourceAliases", () => {
  it("rewrites every module specifier form to a relative path", () => {
    const source = [
      'import a from "@/lib/a.js"',
      'import type { T } from "@/lib/t.js"',
      'import { b } from "@/lib/b.js"',
      'import "@/side.js"',
      'export * from "@/lib/star.js"',
      'export type * from "@/lib/tstar.js"',
      'export { c } from "@/lib/c.js"',
      'export type { D } from "@/lib/d.js"',
      'const e = await import("@/lib/e.js")',
      'type F = typeof import("@/lib/f.js")',
      'vi.mock("@/lib/g.js")',
    ].join("\n")
    const expected = [
      'import a from "../lib/a.js"',
      'import type { T } from "../lib/t.js"',
      'import { b } from "../lib/b.js"',
      'import "../side.js"',
      'export * from "../lib/star.js"',
      'export type * from "../lib/tstar.js"',
      'export { c } from "../lib/c.js"',
      'export type { D } from "../lib/d.js"',
      'const e = await import("../lib/e.js")',
      'type F = typeof import("../lib/f.js")',
      'vi.mock("../lib/g.js")',
    ].join("\n")
    assert.equal(rewrite(source), expected)
  })

  it("keeps the same directory as ./ and never leaves a bare @/", () => {
    assert.equal(
      rewriteSourceAliases('export * from "@/c.js"', join(outputRoot, "x.js"), outputRoot),
      'export * from "./c.js"'
    )
  })

  it("gives an extensionless alias the extension of the emitted module", () => {
    const emitted = new Set([join(outputRoot, "schema", "auth.js"), join(outputRoot, "schema", "index.js")])
    const has = (path) => emitted.has(path)
    const source = [
      'export * from "@/schema/auth"',
      'export * from "@/schema"',
      'export * from "@/schema/missing"',
    ].join("\n")
    assert.equal(
      rewriteSourceAliases(source, join(outputRoot, "x.js"), outputRoot, has),
      ['export * from "./schema/auth.js"', 'export * from "./schema/index.js"', 'export * from "./schema/missing"'].join("\n")
    )
  })

  it("rewrites a CommonJS require of an alias to a relative path", () => {
    assert.equal(
      rewrite('const a = require("@/lib/a.js")'),
      'const a = require("../lib/a.js")'
    )
  })

  it("leaves string constants and other strings starting with @/ unchanged", () => {
    const source = [
      'const route = "@/admin"',
      "const prefix = '@/lib/x.js'",
      'const message = "import from \\"@/y\\""',
      'import c from "@workspace/ui"',
      'import react from "react"',
    ].join("\n")
    assert.equal(rewrite(source), source)
  })
})

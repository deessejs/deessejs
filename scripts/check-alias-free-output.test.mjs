import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  findAliasSpecifiers,
  packedConsumerManifest,
} from "./check-alias-free-output.mjs"

describe("alias-free packed output", () => {
  it("flags alias module specifiers in emitted code and declarations", () => {
    const source = [
      'import { a } from "@/lib/a.js"',
      'export * from "@/lib/b"',
      'export { c } from "@/lib/c"',
      'import "@/lib/d"',
      'const e = await import("@/lib/e")',
      'const f = require("@/lib/f")',
      'type G = import("@/lib/g").G',
      'import type { H } from "@/lib/h"',
    ].join("\n")
    assert.equal(findAliasSpecifiers(source).length, 8)
  })

  it("allows relative specifiers, package names and alias text that is not a specifier", () => {
    const source = [
      'import { a } from "./lib/a.js"',
      'import { b } from "@workspace/core"',
      'import c from "zod"',
      'const label = "@/ is the source root"',
    ].join("\n")
    assert.deepEqual(findAliasSpecifiers(source), [])
  })

  it("installs optional peers required to import every packed export", () => {
    assert.deepEqual(
      packedConsumerManifest({
        name: "deesse",
        peerDependencies: { react: "^19.3.0", next: "^16.4.6" },
        peerDependenciesMeta: {
          react: { optional: true },
          next: { optional: true },
        },
      }),
      {
        name: "packed-consumer",
        private: true,
        type: "module",
        dependencies: { react: "^19.3.0", next: "^16.4.6" },
      }
    )
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  findAliasSpecifiers,
  packedConsumerManifest,
  requiredTarballs,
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

  it("takes every packed workspace package a consumer needs from its own tarball", () => {
    const entry = (name, dependencies = {}, peerDependencies = {}) => ({
      name,
      workspace: name,
      manifest: { dependencies, peerDependencies },
      tarball: `${name}.tgz`,
    })
    const packedByName = new Map(
      [
        entry("@workspace/api", { "@workspace/core": "0.0.0", "external-lib": "^1.0.0" }),
        entry("@workspace/core", {}, { "@workspace/database": "0.0.0" }),
        entry("@workspace/database"),
        entry("@workspace/unrelated"),
      ].map((item) => [item.name, item])
    )
    const workspaceNames = new Set([...packedByName.keys()])
    assert.deepEqual(requiredTarballs(packedByName.get("@workspace/api"), packedByName, workspaceNames), [
      "@workspace/api.tgz",
      "@workspace/core.tgz",
      "@workspace/database.tgz",
    ])
  })

  it("fails on a workspace package dependency that has no packed output", () => {
    const api = {
      name: "api",
      workspace: "api",
      manifest: { dependencies: { "@workspace/cache": "0.0.0" } },
      tarball: "api.tgz",
    }
    assert.throws(
      () => requiredTarballs(api, new Map([["api", api]]), new Set(["api", "@workspace/cache"])),
      /api: workspace package @workspace\/cache has no packed output/
    )
  })
})

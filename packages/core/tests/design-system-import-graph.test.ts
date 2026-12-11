import { describe, expect, it } from "vitest"
import { validateDesignSystemImportGraph } from "../src/design-system/import-graph.js"

describe("design system static import graph", () => {
  it("resolves extensionless files and index files from the declared file list", () => {
    expect(() => validateDesignSystemImportGraph([
      { path: "entry.tsx", content: 'import { Card } from "./components/card"' },
      { path: "components/card/index.tsx", content: "export const Card = 1" },
    ], [])).not.toThrow()
  })

  it("allows the built-in Button only when declared", () => {
    const files = [{ path: "entry.tsx", content: 'import { Button } from "@/components/ui/button"' }]
    expect(() => validateDesignSystemImportGraph(files, ["button"])).not.toThrow()
    expect(() => validateDesignSystemImportGraph(files, [])).toThrow("requires registryDependencies")
  })

  it("reports missing and ambiguous local targets", () => {
    expect(() => validateDesignSystemImportGraph([
      { path: "entry.tsx", content: 'import "./missing"' },
    ], [])).toThrow("does not resolve")
    expect(() => validateDesignSystemImportGraph([
      { path: "entry.tsx", content: 'import "./card"' },
      { path: "card.ts", content: "" },
      { path: "card.tsx", content: "" },
    ], [])).toThrow("is ambiguous")
  })

  it("rejects traversal, external aliases, dynamic imports, and require", () => {
    for (const source of [
      'import "../../escape"',
      'import "react"',
      'const moduleValue = import("./lazy")',
      'const moduleValue = require("./local")',
      'const moduleValue = module.require("./local")',
    ]) {
      expect(() => validateDesignSystemImportGraph([{ path: "entry.tsx", content: source }], [])).toThrow()
    }
  })

  it("rejects unsupported loader capabilities at references, including aliased references", () => {
    for (const source of [
      "const loader = require",
      "const loader = module.require",
      'const loader = module["require"]',
      "const resolver = import.meta.resolve",
      "const loader = globalThis.require",
      'const loader = globalThis["require"]',
      "const createLoader = createRequire",
      "const loader = System.import",
    ]) {
      expect(() => validateDesignSystemImportGraph([{ path: "entry.tsx", content: source }], [])).toThrow()
    }
  })

  it("rejects syntax errors instead of building a partial import graph", () => {
    expect(() => validateDesignSystemImportGraph([
      { path: "entry.tsx", content: 'import { Button from "@/components/ui/button"' },
    ], ["button"])).toThrow("invalid TypeScript syntax")
  })

  it("rejects a local import cycle and accepts explicit JavaScript extension substitution", () => {
    expect(() => validateDesignSystemImportGraph([
      { path: "a.ts", content: 'import "./b"' },
      { path: "b.ts", content: 'import "./a"' },
    ], [])).toThrow("Local import cycle: a.ts -> b.ts -> a.ts")
    expect(() => validateDesignSystemImportGraph([
      { path: "entry.ts", content: 'import "./helper.js"' },
      { path: "helper.ts", content: "" },
    ], [])).not.toThrow()
    expect(() => validateDesignSystemImportGraph([
      { path: "a.ts", content: 'type B = import("./b").B' },
      { path: "b.ts", content: 'type A = import("./a").A' },
    ], [])).toThrow("Local import cycle")
  })
})

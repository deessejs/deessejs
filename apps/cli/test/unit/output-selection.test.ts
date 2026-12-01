import { describe, expect, it } from "vitest"
import { resolveOutputSelection } from "../../src/output/selection.js"

describe("resolveOutputSelection", () => {
  it("defaults to JSON and freezes the selection", () => {
    const result = resolveOutputSelection({})
    expect(result).toEqual({ format: "json", verbose: false })
    expect(Object.isFrozen(result)).toBe(true)
  })
  it("preserves legacy verbose and allows JSON diagnostics", () => {
    expect(resolveOutputSelection({ verbose: true })).toEqual({
      format: "text",
      verbose: true,
    })
    expect(resolveOutputSelection({ json: true, verbose: true })).toEqual({
      format: "json",
      verbose: true,
    })
  })
  it.each([
    { flags: { output: "text" }, format: "text", verbose: false },
    { flags: { output: "json", json: true }, format: "json", verbose: false },
    { flags: { output: "json", verbose: true }, format: "json", verbose: true },
    { flags: { output: "text", verbose: true }, format: "text", verbose: true },
  ])("resolves $flags", ({ flags, format, verbose }) => {
    expect(resolveOutputSelection(flags)).toEqual({ format, verbose })
  })
  it("validates explicit and command-supported formats", () => {
    expect(() => resolveOutputSelection({ output: "yaml" })).toThrow(
      /Unsupported output format/
    )
    expect(() => resolveOutputSelection({ output: "text" }, ["json"])).toThrow(
      /Supported formats: json/
    )
    expect(() =>
      resolveOutputSelection({ output: "text", json: true })
    ).toThrow(/Conflicting output formats/)
  })
})

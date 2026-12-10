import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { Button as RadixButton } from "@workspace/ui/components/button"
import { Button as BaseUiButton } from "@deessejs/ui"
import { describe, expect, it } from "vitest"
import {
  createStaticPreviewDocument,
  renderStaticPreviewMarkup,
  STATIC_PREVIEW_SANDBOX,
} from "../components/admin/design-system/static-preview-render"

describe("design system static preview", () => {
  it("renders escaped literal JSX through the static source grammar", () => {
    const source = [
      "export function Example() {",
      "  return <section>{\"<script>unsafe</script>\"}</section>",
      "}",
    ].join("\n")

    expect(renderStaticPreviewMarkup(source)).toBe(
      "<section>&lt;script&gt;unsafe&lt;/script&gt;</section>"
    )
  })

  it("rejects author statements without evaluating submitted source", () => {
    const marker = "__deesseDesignSystemPreviewExecutionProbe"
    Reflect.deleteProperty(globalThis, marker)
    const source = [
      `globalThis.${marker} = true`,
      "export function Example() { return <section>Safe</section> }",
    ].join("\n")

    expect(() => renderStaticPreviewMarkup(source)).toThrow("supports one component function")
    expect(Reflect.has(globalThis, marker)).toBe(false)
  })

  it("renders declared trusted Button adapters for both profiles", () => {
    const source = [
      'import { Button } from "@/components/ui/button"',
      "export function Example() { return <Button>Continue</Button> }",
    ].join("\n")

    const radix = renderStaticPreviewMarkup(source, "radix", ["button"])
    const baseUi = renderStaticPreviewMarkup(source, "base-ui", ["button"])
    expect(radix).toContain("data-slot=\"button\"")
    expect(radix).toContain("data-variant=\"default\"")
    expect(radix).toContain("data-size=\"default\"")
    expect(radix).toContain("type=\"button\"")
    expect(radix).toContain("tabindex=\"-1\"")
    expect(radix).toContain("rounded-lg")
    expect(baseUi).toContain("rounded-md")
    expect(radix).toBe(renderToStaticMarkup(
      React.createElement(RadixButton, { type: "button", tabIndex: -1, variant: "default", size: "default" }, "Continue"),
    ))
    expect(baseUi).toBe(renderToStaticMarkup(
      React.createElement(BaseUiButton, { type: "button", tabIndex: -1, variant: "default", size: "default" }, "Continue"),
    ))
    expect(() => renderStaticPreviewMarkup(source, "radix", [])).toThrow("requires registryDependencies")
    expect(() => renderStaticPreviewMarkup(
      "export function Example() { return <button>Continue</button> }",
      "radix",
      ["button"],
    ))
      .toThrow("does not support <button>")
  })

  it("rejects author styles and unsupported Button APIs", () => {
    const source = [
      'import { Button } from "@/components/ui/button"',
      'export function Example() { return <Button className="text-red-500">Run</Button> }',
    ].join("\n")
    expect(() => renderStaticPreviewMarkup(source, "radix", ["button"]))
      .toThrow("does not accept the className attribute here")
    expect(() => renderStaticPreviewMarkup([
      'import { Button } from "@/components/ui/button"',
      'export function Example() { return <Button size="xs">Run</Button> }',
    ].join("\n"), "base-ui", ["button"])).toThrow("not available in the Base UI adapter")
  })

  it("rejects source without a static JSX root or with dynamic expressions", () => {
    expect(() => renderStaticPreviewMarkup("export function Example() { return <section>"))
      .toThrow("must be valid static TSX")
    expect(() => renderStaticPreviewMarkup("export function Example() {}"))
      .toThrow("component with one static JSX return")
    expect(() => renderStaticPreviewMarkup("export function Example() { if (true) return <p>A</p>; return <p>B</p> }"))
      .toThrow("one static JSX return and no parameters or other statements")
    expect(() => renderStaticPreviewMarkup("export function Example() { return <p>{runCode()}</p> }"))
      .toThrow("Dynamic JSX expressions are not rendered in this isolated preview.")
  })

  it("keeps the document inert, network-restricted, and in an opaque sandbox", () => {
    const document = createStaticPreviewDocument("<section>Safe</section>", "", false)

    expect(STATIC_PREVIEW_SANDBOX).toBe("")
    expect(document).toContain("default-src 'none'")
    expect(document).toContain("script-src 'none'")
    expect(document).toContain("connect-src 'none'")
    expect(document).toContain("img-src 'none'")
    expect(document).toContain("form-action 'none'")
    expect(document).toContain("<main inert>")
    expect(document).not.toContain("<script")
    expect(document).not.toContain(" src=")
    expect(document).not.toContain("fetch(")
    expect(document).not.toContain("localStorage")
    expect(document).not.toContain("document.cookie")
  })
})

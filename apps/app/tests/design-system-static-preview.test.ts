import { describe, expect, it } from "vitest"
import {
  createStaticPreviewDocument,
  renderStaticPreviewMarkup,
  STATIC_PREVIEW_SANDBOX,
} from "../components/admin/design-system/static-preview-render"

describe("design system static preview", () => {
  it("renders only escaped literal JSX without executing submitted source", () => {
    const source = [
      'throw new Error("submitted TSX must remain data")',
      "export function Example() {",
      "  return <section>{\"<script>unsafe</script>\"}</section>",
      "}",
    ].join("\n")

    expect(renderStaticPreviewMarkup(source)).toBe(
      "<section>&lt;script&gt;unsafe&lt;/script&gt;</section>"
    )
  })

  it("shows unsupported imported primitives as unavailable instead of substituting HTML", () => {
    const source = [
      'import { Button } from "@/components/ui/button"',
      "export function Example() { return <Button>Continue</Button> }",
    ].join("\n")

    expect(() => renderStaticPreviewMarkup(source)).toThrow(
      "The preview does not support <Button> yet."
    )
  })

  it("rejects source without a static JSX root or with dynamic expressions", () => {
    expect(() => renderStaticPreviewMarkup("export function Example() {}"))
      .toThrow("A static JSX return is required for the visual preview.")
    expect(() => renderStaticPreviewMarkup("export function Example() { return <p>{runCode()}</p> }"))
      .toThrow("Dynamic JSX expressions are not rendered in this isolated preview.")
  })

  it("keeps the document inert, network-restricted, and in an opaque sandbox", () => {
    const document = createStaticPreviewDocument("<section>Safe</section>", "", false)

    expect(STATIC_PREVIEW_SANDBOX).toBe("")
    expect(document).toContain("default-src 'none'")
    expect(document).toContain("script-src 'none'")
    expect(document).toContain("connect-src 'none'")
    expect(document).toContain("form-action 'none'")
    expect(document).not.toContain("<script")
    expect(document).not.toContain(" src=")
  })
})

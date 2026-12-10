import * as ts from "typescript"

const ALLOWED_TAGS = new Set([
  "article", "button", "div", "em", "footer", "h1", "h2", "h3", "h4",
  "header", "label", "li", "main", "ol", "p", "section", "span",
  "strong", "ul",
])
const ALLOWED_ATTRIBUTES = new Set(["className", "title", "type", "disabled", "aria-label"])

export const STATIC_PREVIEW_SANDBOX = ""

function escapeText(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

function escapeAttribute(value: string) {
  return escapeText(value).replaceAll('"', "&quot;").replaceAll("'", "&#39;")
}

function findRoot(file: ts.SourceFile): ts.JsxElement | ts.JsxSelfClosingElement | undefined {
  let root: ts.JsxElement | ts.JsxSelfClosingElement | undefined
  const visit = (node: ts.Node): void => {
    if (root) return
    if (ts.isReturnStatement(node) && node.expression && (ts.isJsxElement(node.expression) || ts.isJsxSelfClosingElement(node.expression))) {
      root = node.expression
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return root
}

function renderAttribute(property: ts.JsxAttributeLike, file: ts.SourceFile): string {
  if (!ts.isJsxAttribute(property)) throw new Error("Spread props are not rendered in the visual preview.")
  const name = property.name.getText(file)
  if (!ALLOWED_ATTRIBUTES.has(name)) throw new Error(`The preview does not accept the ${name} attribute.`)
  if (name === "disabled" && !property.initializer) return " disabled"
  if (!property.initializer || !ts.isStringLiteral(property.initializer)) {
    throw new Error(`The ${name} preview attribute must be a static string.`)
  }
  let value = property.initializer.text
  if (name === "className") {
    const tokens = value.split(/\s+/).filter(Boolean)
    if (tokens.some((token) => !/^[a-zA-Z0-9_:/.-]+$/.test(token))) {
      throw new Error("Arbitrary class values are not rendered in the visual preview.")
    }
    value = tokens.join(" ")
  }
  const htmlName = name === "className" ? "class" : name
  return ` ${htmlName}="${escapeAttribute(value)}"`
}

function renderAttributes(attributes: ts.JsxAttributes, file: ts.SourceFile): string {
  return attributes.properties.map((property) => renderAttribute(property, file)).join("")
}

function renderNode(node: ts.JsxChild | ts.JsxElement | ts.JsxSelfClosingElement, file: ts.SourceFile): string {
  if (ts.isJsxText(node)) return escapeText(node.text.replace(/\s+/g, " "))
  if (ts.isJsxExpression(node)) {
    if (!node.expression || (!ts.isStringLiteral(node.expression) && !ts.isNumericLiteral(node.expression))) {
      throw new Error("Dynamic JSX expressions are not rendered in this isolated preview.")
    }
    return escapeText(node.expression.text)
  }
  if (ts.isJsxFragment(node)) return node.children.map((child) => renderNode(child, file)).join("")
  if (ts.isJsxElement(node)) {
    const tag = node.openingElement.tagName.getText(file)
    if (!ALLOWED_TAGS.has(tag)) throw new Error(`The preview does not support <${tag}> yet.`)
    const attrs = renderAttributes(node.openingElement.attributes, file)
    const children = node.children.map((child) => renderNode(child, file)).join("")
    return `<${tag}${attrs}>${children}</${tag}>`
  }
  if (ts.isJsxSelfClosingElement(node)) {
    const tag = node.tagName.getText(file)
    if (!ALLOWED_TAGS.has(tag)) throw new Error(`The preview does not support <${tag}> yet.`)
    return `<${tag}${renderAttributes(node.attributes, file)}></${tag}>`
  }
  throw new Error("The preview contains unsupported JSX syntax.")
}

export function renderStaticPreviewMarkup(source: string): string {
  if (!source.trim()) throw new Error("Add TSX source to preview this item.")
  if (source.length > 131_072) throw new Error("Preview source is over the supported size limit.")
  const file = ts.createSourceFile("registry-preview.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  if (file.parseDiagnostics.length > 0) throw new Error("The preview source has invalid TypeScript/TSX syntax.")
  const root = findRoot(file)
  if (!root) throw new Error("A static JSX return is required for the visual preview.")
  return renderNode(root, file)
}

export function createStaticPreviewDocument(markup: string, css: string, compact: boolean): string {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><style>html,body{margin:0;min-height:100%;background:#fff;color:#161616;font-family:Arial,sans-serif}body{padding:${compact ? "12px" : "24px"}}${css}</style><main>${markup}</main>`
}

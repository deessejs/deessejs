import * as ts from "typescript"
import { getTrustedButtonPreview, type ButtonPreviewProfile } from "./button-preview-adapters"

const ALLOWED_TAGS = new Set([
  "article", "div", "em", "footer", "h1", "h2", "h3", "h4", "header", "label",
  "li", "main", "ol", "p", "section", "span", "strong", "ul",
])
const ALLOWED_ATTRIBUTES = new Set(["title", "aria-label", "variant", "size", "type", "disabled"])
const BUTTON_ALIAS = "@/components/ui/button"

export const STATIC_PREVIEW_SANDBOX = ""

function escapeText(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

function escapeAttribute(value: string): string {
  return escapeText(value).replaceAll('"', "&quot;").replaceAll("'", "&#39;")
}

function findRoot(file: ts.SourceFile): ts.JsxElement | ts.JsxSelfClosingElement | undefined {
  let root: ts.JsxElement | ts.JsxSelfClosingElement | undefined
  let count = 0
  const visit = (node: ts.Node): void => {
    if (ts.isReturnStatement(node) && node.expression && (ts.isJsxElement(node.expression) || ts.isJsxSelfClosingElement(node.expression))) {
      root ??= node.expression
      count += 1
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  if (count > 1) throw new Error("The preview supports one static JSX return.")
  return root
}

function findButtonName(file: ts.SourceFile, registryDependencies: string[]): string | null {
  let localName: string | null = null
  for (const statement of file.statements) {
    const importedName = readButtonImport(statement)
    if (!importedName) continue
    if (localName) throw new Error("The preview supports one imported Button binding.")
    localName = importedName
  }
  if (localName && !registryDependencies.includes("button")) {
    throw new Error("The Button preview requires registryDependencies to declare button.")
  }
  return localName
}

function readButtonImport(statement: ts.Statement): string | null {
  if (!ts.isImportDeclaration(statement)) return null
  if (!ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== BUTTON_ALIAS) {
    throw new Error("The preview supports only the declared built-in Button import.")
  }
  const clause = statement.importClause
  if (!clause || clause.isTypeOnly || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)
    || clause.namedBindings.elements.length !== 1) {
    throw new Error("The preview supports only a named Button import from the built-in alias.")
  }
  const element = clause.namedBindings.elements[0]
  if (!element || (element.propertyName?.text !== "Button" && element.name.text !== "Button")) {
    throw new Error("The preview import must bind Button from the built-in alias.")
  }
  return element.name.text
}

function attributeValue(property: ts.JsxAttribute, file: ts.SourceFile): string {
  if (!property.initializer || !ts.isStringLiteral(property.initializer)) {
    throw new Error(`${property.name.getText(file)} must be a static string in the preview.`)
  }
  return property.initializer.text
}

function renderAttributes(attributes: ts.JsxAttributes, file: ts.SourceFile): string {
  return attributes.properties.map((property) => {
    if (!ts.isJsxAttribute(property)) throw new Error("Spread props are not rendered in the visual preview.")
    const name = property.name.getText(file)
    if (!ALLOWED_ATTRIBUTES.has(name) || name === "variant" || name === "size") {
      throw new Error(`The preview does not accept the ${name} attribute here.`)
    }
    if (name === "disabled") return renderDisabledAttribute(property)
    if (name === "type" && attributeValue(property, file) !== "button") {
      throw new Error("Only type=button is supported in the non-interactive preview.")
    }
    return ` ${name}="${escapeAttribute(attributeValue(property, file))}"`
  }).join("")
}

function renderButtonAttribute(property: ts.JsxAttributeLike, file: ts.SourceFile): string {
  if (!ts.isJsxAttribute(property)) throw new Error("Button spread props are not supported in the preview.")
  const name = property.name.getText(file)
  if (!ALLOWED_ATTRIBUTES.has(name) || name === "variant" || name === "size") {
    throw new Error(`The preview does not accept the ${name} attribute here.`)
  }
  if (name === "disabled") return renderDisabledAttribute(property)
  const value = attributeValue(property, file)
  if (name === "type" && value !== "button") throw new Error("Only type=button is supported in the non-interactive preview.")
  return ` ${name}="${escapeAttribute(value)}"`
}

function renderDisabledAttribute(property: ts.JsxAttribute): string {
  if (!property.initializer) return " disabled"
  if (ts.isJsxExpression(property.initializer)
    && (property.initializer.expression?.kind === ts.SyntaxKind.TrueKeyword
      || property.initializer.expression?.kind === ts.SyntaxKind.FalseKeyword)) {
    return property.initializer.expression.kind === ts.SyntaxKind.TrueKeyword ? " disabled" : ""
  }
  throw new Error("The disabled preview prop must be a static boolean.")
}

function renderButton(
  tag: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  children: readonly ts.JsxChild[],
  file: ts.SourceFile,
  profile: ButtonPreviewProfile,
): string {
  let variant = "default"
  let size = "default"
  const safeAttributes: string[] = []
  for (const property of tag.attributes.properties) {
    if (!ts.isJsxAttribute(property)) throw new Error("Button spread props are not supported in the preview.")
    const name = property.name.getText(file)
    if (name === "variant" || name === "size") {
      const value = attributeValue(property, file)
      if (name === "variant") variant = value
      else size = value
    } else {
      safeAttributes.push(renderButtonAttribute(property, file))
    }
  }
  const className = getTrustedButtonPreview(profile, variant, size)
  const content = children.map((child) => renderNode(child, file, null, profile)).join("")
  return `<button type="button" tabindex="-1" data-slot="button" data-variant="${escapeAttribute(variant)}" data-size="${escapeAttribute(size)}" class="${escapeAttribute(className)}"${safeAttributes.join("")}>${content}</button>`
}

function renderNode(
  node: ts.JsxChild | ts.JsxElement | ts.JsxSelfClosingElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): string {
  if (ts.isJsxText(node)) return escapeText(node.text.replace(/\s+/g, " "))
  if (ts.isJsxExpression(node)) return renderJsxExpression(node)
  if (ts.isJsxFragment(node)) return renderChildren(node.children, file, buttonName, profile)
  if (ts.isJsxElement(node)) return renderElement(node, file, buttonName, profile)
  if (ts.isJsxSelfClosingElement(node)) return renderSelfClosingElement(node, file, buttonName, profile)
  throw new Error("The preview contains unsupported JSX syntax.")
}

function renderJsxExpression(node: ts.JsxExpression): string {
  if (!node.expression || (!ts.isStringLiteral(node.expression) && !ts.isNumericLiteral(node.expression))) {
    throw new Error("Dynamic JSX expressions are not rendered in this isolated preview.")
  }
  return escapeText(node.expression.text)
}

function renderChildren(
  children: readonly ts.JsxChild[],
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): string {
  return children.map((child) => renderNode(child, file, buttonName, profile)).join("")
}

function renderElement(
  node: ts.JsxElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): string {
  const tag = node.openingElement.tagName.getText(file)
  if (buttonName && tag === buttonName) return renderButton(node.openingElement, node.children, file, profile)
  assertAllowedTag(tag)
  const attrs = renderAttributes(node.openingElement.attributes, file)
  const children = renderChildren(node.children, file, buttonName, profile)
  return `<${tag}${attrs}>${children}</${tag}>`
}

function renderSelfClosingElement(
  node: ts.JsxSelfClosingElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): string {
  const tag = node.tagName.getText(file)
  if (buttonName && tag === buttonName) return renderButton(node, [], file, profile)
  assertAllowedTag(tag)
  return `<${tag}${renderAttributes(node.attributes, file)}></${tag}>`
}

function assertAllowedTag(tag: string): void {
  if (!ALLOWED_TAGS.has(tag)) throw new Error(`The preview does not support <${tag}> yet.`)
}

export function renderStaticPreviewMarkup(
  source: string,
  profile: ButtonPreviewProfile = "radix",
  registryDependencies: string[] = [],
): string {
  if (!source.trim()) throw new Error("Add TSX source to preview this item.")
  if (source.length > 131_072) throw new Error("Preview source is over the supported size limit.")
  const file = ts.createSourceFile("registry-preview.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const root = findRoot(file)
  if (!root) throw new Error("A static JSX return is required for the visual preview.")
  return renderNode(root, file, findButtonName(file, registryDependencies), profile)
}

export function createStaticPreviewDocument(markup: string, css: string, compact: boolean): string {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; connect-src 'none'; img-src 'none'; style-src 'unsafe-inline'; font-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'"><style>html,body{margin:0;min-height:100%;background:#fff;color:#161616;font-family:Arial,sans-serif}body{padding:${compact ? "12px" : "24px"}}main{pointer-events:none}${css}</style><main inert>${markup}</main>`
}

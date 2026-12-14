import * as ts from "typescript"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { getTrustedButtonPreview, type ButtonPreviewProfile } from "@/components/admin/design-system/button-preview-adapters"

const ALLOWED_TAGS = new Set([
  "article", "div", "em", "footer", "h1", "h2", "h3", "h4", "header", "label",
  "li", "main", "ol", "p", "section", "span", "strong", "ul",
])
const ALLOWED_ATTRIBUTES = new Set(["title", "aria-label", "variant", "size", "type", "disabled"])
const BUTTON_ALIAS = "@/components/ui/button"

export const STATIC_PREVIEW_SANDBOX = ""

type SafeAttributes = {
  title?: string
  "aria-label"?: string
  type?: "button"
  disabled?: boolean
}

function findRoot(file: ts.SourceFile): ts.JsxElement | ts.JsxSelfClosingElement | undefined {
  let component: ts.FunctionDeclaration | undefined
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) continue
    if (ts.isFunctionDeclaration(statement) && !component) {
      component = statement
      continue
    }
    throw new Error("The preview supports one component function and the declared built-in Button import only.")
  }
  if (component?.asteriskToken || component?.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)) {
    throw new Error("The preview supports only synchronous component functions.")
  }
  if (!component?.body || component.parameters.length > 0 || component.body.statements.length !== 1) {
    throw new Error("The preview supports a component with one static JSX return and no parameters or other statements.")
  }
  const [statement] = component.body.statements
  if (!statement || !ts.isReturnStatement(statement) || !statement.expression) {
    throw new Error("The preview supports one static JSX return.")
  }
  if (ts.isJsxElement(statement.expression) || ts.isJsxSelfClosingElement(statement.expression)) return statement.expression
  throw new Error("The preview supports one static JSX return.")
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
  if (!clause || clause.isTypeOnly || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) {
    throw new Error("The preview supports only a named Button import from the built-in alias.")
  }
  const bindings = clause.namedBindings
  if (bindings.elements.length !== 1) {
    throw new Error("The preview supports one named Button import from the built-in alias.")
  }
  const element = bindings.elements[0]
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

function disabledValue(property: ts.JsxAttribute): boolean {
  if (!property.initializer) return true
  if (ts.isJsxExpression(property.initializer)
    && (property.initializer.expression?.kind === ts.SyntaxKind.TrueKeyword
      || property.initializer.expression?.kind === ts.SyntaxKind.FalseKeyword)) {
    return property.initializer.expression.kind === ts.SyntaxKind.TrueKeyword
  }
  throw new Error("The disabled preview prop must be a static boolean.")
}

function renderAttributes(attributes: ts.JsxAttributes, file: ts.SourceFile): SafeAttributes {
  const safe: SafeAttributes = {}
  for (const property of attributes.properties) {
    if (!ts.isJsxAttribute(property)) throw new Error("Spread props are not rendered in the visual preview.")
    const name = property.name.getText(file)
    if (!ALLOWED_ATTRIBUTES.has(name) || name === "variant" || name === "size") {
      throw new Error(`The preview does not accept the ${name} attribute here.`)
    }
    if (name === "disabled") {
      safe.disabled = disabledValue(property)
      continue
    }
    const value = attributeValue(property, file)
    if (name === "type" && value !== "button") {
      throw new Error("Only type=button is supported in the non-interactive preview.")
    }
    if (name === "title" || name === "aria-label") safe[name] = value
    else if (name === "type") safe.type = "button"
  }
  return safe
}

function renderButtonAttribute(property: ts.JsxAttributeLike, file: ts.SourceFile, safe: SafeAttributes): void {
  if (!ts.isJsxAttribute(property)) throw new Error("Button spread props are not supported in the preview.")
  const name = property.name.getText(file)
  if (!ALLOWED_ATTRIBUTES.has(name)) throw new Error(`The preview does not accept the ${name} attribute here.`)
  if (name === "variant" || name === "size") return
  if (name === "disabled") {
    safe.disabled = disabledValue(property)
    return
  }
  const value = attributeValue(property, file)
  if (name === "type" && value !== "button") {
    throw new Error("Only type=button is supported in the non-interactive preview.")
  }
  if (name === "title" || name === "aria-label") safe[name] = value
  else if (name === "type") safe.type = "button"
}

function renderButton(
  tag: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  children: readonly ts.JsxChild[],
  file: ts.SourceFile,
  profile: ButtonPreviewProfile,
): React.ReactElement {
  let variant = "default"
  let size = "default"
  const safeAttributes: SafeAttributes = {}
  for (const property of tag.attributes.properties) {
    if (!ts.isJsxAttribute(property)) throw new Error("Button spread props are not supported in the preview.")
    const name = property.name.getText(file)
    if (name === "variant" || name === "size") {
      const value = attributeValue(property, file)
      if (name === "variant") variant = value
      else size = value
    } else {
      renderButtonAttribute(property, file, safeAttributes)
    }
  }
  const content = renderChildren(children, file, null, profile)
  return getTrustedButtonPreview(profile, variant, size, safeAttributes, content)
}

function renderNode(
  node: ts.JsxChild | ts.JsxElement | ts.JsxSelfClosingElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): React.ReactNode {
  if (ts.isJsxText(node)) return node.text.replace(/\s+/g, " ")
  if (ts.isJsxExpression(node)) return renderJsxExpression(node)
  if (ts.isJsxFragment(node)) return React.createElement(React.Fragment, null, ...renderChildren(node.children, file, buttonName, profile))
  if (ts.isJsxElement(node)) return renderElement(node, file, buttonName, profile)
  if (ts.isJsxSelfClosingElement(node)) return renderSelfClosingElement(node, file, buttonName, profile)
  throw new Error("The preview contains unsupported JSX syntax.")
}

function renderJsxExpression(node: ts.JsxExpression): string {
  if (!node.expression || (!ts.isStringLiteral(node.expression) && !ts.isNumericLiteral(node.expression))) {
    throw new Error("Dynamic JSX expressions are not rendered in this isolated preview.")
  }
  return node.expression.text
}

function renderChildren(
  children: readonly ts.JsxChild[],
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): React.ReactNode[] {
  return children.map((child) => renderNode(child, file, buttonName, profile))
}

function renderElement(
  node: ts.JsxElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): React.ReactNode {
  const tag = node.openingElement.tagName.getText(file)
  if (buttonName && tag === buttonName) return renderButton(node.openingElement, node.children, file, profile)
  assertAllowedTag(tag)
  return React.createElement(
    tag,
    renderAttributes(node.openingElement.attributes, file),
    ...renderChildren(node.children, file, buttonName, profile),
  )
}

function renderSelfClosingElement(
  node: ts.JsxSelfClosingElement,
  file: ts.SourceFile,
  buttonName: string | null,
  profile: ButtonPreviewProfile,
): React.ReactNode {
  const tag = node.tagName.getText(file)
  if (buttonName && tag === buttonName) return renderButton(node, [], file, profile)
  assertAllowedTag(tag)
  return React.createElement(tag, renderAttributes(node.attributes, file))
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
  const parseDiagnostics: unknown = Reflect.get(file, "parseDiagnostics")
  if (!Array.isArray(parseDiagnostics) || parseDiagnostics.length > 0) {
    throw new Error("The preview source must be valid static TSX.")
  }
  const root = findRoot(file)
  if (!root) throw new Error("A static JSX return is required for the visual preview.")
  const tree = renderNode(root, file, findButtonName(file, registryDependencies), profile)
  return renderToStaticMarkup(tree)
}

export function createStaticPreviewDocument(markup: string, css: string, compact: boolean): string {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; connect-src 'none'; img-src 'none'; style-src 'unsafe-inline'; font-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'"><style>html,body{margin:0;min-height:100%;background:#fff;color:#161616;font-family:Arial,sans-serif}body{padding:${compact ? "12px" : "24px"}}main{pointer-events:none}${css}</style><main inert>${markup}</main>`
}

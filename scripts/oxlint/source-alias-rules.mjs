import { localAliasSpecifier, VI_MODULE_METHODS } from "./source-alias.mjs"

function isViModuleCall(node) {
  const callee = node.callee
  if (callee?.type !== "MemberExpression") return false
  if (callee.object?.type !== "Identifier" || callee.object.name !== "vi") {
    return false
  }
  return (
    callee.property?.type === "Identifier" &&
    VI_MODULE_METHODS.has(callee.property.name)
  )
}

const plugin = {
  meta: { name: "source-alias-rules", version: "1.0.0" },
  rules: {
    "no-relative-source-import": {
      meta: {
        type: "suggestion",
        schema: [],
        messages: {
          useAlias:
            'Import "{{alias}}" through the local source alias instead of "{{specifier}}".',
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""

        function check(literal) {
          if (literal?.type !== "Literal" || typeof literal.value !== "string") {
            return
          }
          const alias = localAliasSpecifier(filename, literal.value)
          if (alias === null) return
          context.report({
            node: literal,
            messageId: "useAlias",
            data: { alias, specifier: literal.value },
          })
        }

        return {
          ImportDeclaration(node) {
            check(node.source)
          },
          ExportAllDeclaration(node) {
            check(node.source)
          },
          ExportNamedDeclaration(node) {
            check(node.source)
          },
          ImportExpression(node) {
            check(node.source)
          },
          TSImportType(node) {
            check(node.source)
          },
          CallExpression(node) {
            if (isViModuleCall(node)) check(node.arguments[0])
          },
        }
      },
    },
  },
}

export default plugin

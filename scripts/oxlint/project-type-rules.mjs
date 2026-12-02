import { readdirSync } from "node:fs"
import { dirname, resolve } from "node:path"

function countMembers(node) {
  if (node.type === "TSTypeLiteral") return node.members.length
  if (node.type === "TSInterfaceDeclaration") return node.body.body.length
  return 0
}

function containsInlineObjectType(node) {
  const pending = [node]
  const visited = new Set()

  while (pending.length > 0) {
    const current = pending.pop()
    if (!current || typeof current !== "object" || visited.has(current))
      continue
    visited.add(current)
    if (current.type === "TSTypeLiteral") return true

    for (const [key, value] of Object.entries(current)) {
      if (
        key === "parent" ||
        key === "loc" ||
        key === "range" ||
        key === "tokens" ||
        key === "comments"
      )
        continue
      if (Array.isArray(value)) pending.push(...value)
      else if (value && typeof value === "object") pending.push(value)
    }
  }

  return false
}

function checkNamedParameterTypes(context, node) {
  for (const parameter of node.params ?? []) {
    const target =
      parameter.type === "AssignmentPattern"
        ? parameter.left
        : parameter.type === "RestElement"
          ? parameter.argument
          : parameter
    if (
      target.typeAnnotation &&
      containsInlineObjectType(target.typeAnnotation.typeAnnotation)
    ) {
      context.report({
        node: target.typeAnnotation,
        message:
          "Extract inline object parameter types into a named type or interface.",
      })
    }
  }
}

function resolveVariable(scope, name) {
  for (let current = scope; current; current = current.upper) {
    const found = current.set?.get(name)
    if (found) return found
  }
  return undefined
}

function importedFromReact(variable, importedNames) {
  return (
    variable?.defs?.some((definition) => {
      const specifier = definition.node
      if (
        (definition.parent?.source?.value ??
          specifier?.parent?.source?.value) !== "react"
      )
        return false
      if (
        specifier?.type === "ImportNamespaceSpecifier" ||
        specifier?.type === "ImportDefaultSpecifier"
      )
        return true
      return (
        specifier?.type === "ImportSpecifier" &&
        importedNames.includes(
          specifier.imported?.name ?? specifier.imported?.value
        )
      )
    }) ?? false
  )
}

function appHooksDirectory(filename) {
  const normalized = filename.replaceAll("\\", "/")
  if (/(?:^|\/)apps\/web\//.test(normalized)) return "apps/web/src/hooks/"
  if (/(?:^|\/)apps\/app\//.test(normalized)) return "apps/app/hooks/"
  return null
}

function isWithinHooksDirectory(filename) {
  const normalized = filename.replaceAll("\\", "/")
  const expected = appHooksDirectory(normalized)
  return (
    expected !== null &&
    new RegExp(`(?:^|/)${expected.replaceAll("/", "\\/")}`).test(normalized)
  )
}

function hasHookCall(node) {
  let found = false
  const visit = (current) => {
    if (!current || found) return
    if (current.type === "CallExpression") {
      const callee = current.callee
      if (
        (callee.type === "Identifier" && /^use[A-Z0-9]/.test(callee.name)) ||
        (callee.type === "MemberExpression" &&
          !callee.computed &&
          /^use[A-Z0-9]/.test(callee.property.name))
      )
        found = true
    }
    for (const [key, value] of Object.entries(current)) {
      if (["parent", "loc", "range", "tokens", "comments"].includes(key))
        continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === "object") visit(value)
    }
  }
  visit(node.body)
  return found
}

function memberName(expression) {
  if (!expression.computed && expression.property.type === "Identifier")
    return expression.property.name
  if (
    expression.computed &&
    expression.property.type === "Literal" &&
    typeof expression.property.value === "string"
  )
    return expression.property.value
  return null
}

function cliCommandModulePath(filename) {
  const normalized = filename.replaceAll("\\", "/")
  const marker = "/apps/cli/src/commands/"
  const markerIndex = normalized.lastIndexOf(marker)
  if (markerIndex === -1) return null
  return normalized.slice(markerIndex + marker.length)
}

function commandName(node) {
  const argument = node.arguments?.[0]
  return argument?.type === "Literal" && typeof argument.value === "string"
    ? argument.value
    : null
}

function exportedCommandBindings(program) {
  const bindings = []
  for (const statement of program.body ?? []) {
    if (statement.type !== "ExportNamedDeclaration") continue
    const declaration = statement.declaration
    if (declaration?.type !== "VariableDeclaration") continue
    for (const declarator of declaration.declarations) {
      if (
        declarator.id.type === "Identifier" &&
        /Command$/.test(declarator.id.name) &&
        declarator.init &&
        ["NewExpression", "CallExpression"].includes(declarator.init.type)
      ) {
        bindings.push(declarator)
      }
    }
  }
  return bindings
}

function reportCommandStructure(context, node, message) {
  context.report({ node, message })
}

function resolveCommandModuleImport(filename, source) {
  if (!source.startsWith(".")) return null
  return resolve(dirname(filename), source.replace(/\.(?:[cm]?js)$/, ".ts"))
}

function siblingCommandModules(filename) {
  const directory = dirname(filename)
  const modules = new Set()
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".ts")) {
      if (
        entry.name !== "index.ts" &&
        entry.name !== "shared.ts" &&
        !entry.name.endsWith(".types.ts") &&
        !entry.name.endsWith(".format.ts")
      ) {
        modules.add(resolve(directory, entry.name))
      }
      continue
    }
    if (
      entry.isDirectory() &&
      readdirSync(resolve(directory, entry.name)).includes("index.ts")
    ) {
      modules.add(resolve(directory, entry.name, "index.ts"))
    }
  }
  return modules
}

function isReactNamespaceVariable(variable, scope, visited) {
  if (!variable || visited.has(variable)) return false
  visited.add(variable)
  if (importedFromReact(variable, [])) return true
  return (
    variable.defs?.some((definition) => {
      const declarator = definition.node
      if (
        declarator?.type !== "VariableDeclarator" ||
        declarator.init?.type !== "Identifier"
      )
        return false
      const declarationScope = variable.scope ?? scope
      return isReactNamespaceVariable(
        resolveVariable(declarationScope, declarator.init.name),
        declarationScope,
        visited
      )
    }) ?? false
  )
}

function isEffectVariable(variable, scope, visited = new Set()) {
  if (!variable || visited.has(variable)) return false
  visited.add(variable)
  if (importedFromReact(variable, ["useEffect", "useLayoutEffect"])) return true
  return (
    variable.defs?.some((definition) => {
      const declarator = definition.node
      if (declarator?.type !== "VariableDeclarator" || !declarator.init)
        return false
      const declarationScope = variable.scope ?? scope
      const init = declarator.init
      if (init.type === "Identifier") {
        return isEffectVariable(
          resolveVariable(declarationScope, init.name),
          declarationScope,
          visited
        )
      }
      if (
        init.type === "MemberExpression" &&
        ["useEffect", "useLayoutEffect"].includes(memberName(init))
      ) {
        return (
          init.object.type === "Identifier" &&
          isReactNamespaceVariable(
            resolveVariable(declarationScope, init.object.name),
            declarationScope,
            new Set()
          )
        )
      }
      return false
    }) ?? false
  )
}

function isReactEffectCall(context, node) {
  const scope = context.sourceCode?.getScope?.(node) ?? context.getScope?.()
  const callee = node.callee
  if (callee.type === "Identifier")
    return isEffectVariable(resolveVariable(scope, callee.name), scope)
  if (
    callee.type === "MemberExpression" &&
    ["useEffect", "useLayoutEffect"].includes(memberName(callee)) &&
    callee.object.type === "Identifier"
  ) {
    return isReactNamespaceVariable(
      resolveVariable(scope, callee.object.name),
      scope,
      new Set()
    )
  }
  return false
}

const plugin = {
  meta: { name: "project-type-rules", version: "1.0.0" },
  rules: {
    "max-type-members": {
      meta: {
        type: "suggestion",
        schema: [{ type: "integer", minimum: 1 }],
        messages: {
          tooMany:
            "Type has {{actual}} members; the maximum is {{maximum}}. Compose smaller types instead.",
        },
      },
      create(context) {
        const maximum = context.options[0] ?? 6
        return {
          TSTypeLiteral(node) {
            reportMemberCount(context, node, maximum)
          },
          TSInterfaceDeclaration(node) {
            reportMemberCount(context, node, maximum)
          },
        }
      },
    },
    "named-parameter-types": {
      meta: {
        type: "suggestion",
        schema: [],
        messages: {
          inline:
            "Extract inline object parameter types into a named type or interface.",
        },
      },
      create(context) {
        return {
          FunctionDeclaration: (node) =>
            checkNamedParameterTypes(context, node),
          FunctionExpression: (node) => checkNamedParameterTypes(context, node),
          ArrowFunctionExpression: (node) =>
            checkNamedParameterTypes(context, node),
          TSDeclareFunction: (node) => checkNamedParameterTypes(context, node),
          TSMethodSignature: (node) => checkNamedParameterTypes(context, node),
          TSFunctionType: (node) => checkNamedParameterTypes(context, node),
          TSConstructorType: (node) => checkNamedParameterTypes(context, node),
        }
      },
    },
    "cli-command-structure": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Keep each CLI command in its own file and register every command file from its group index.ts.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        const relativePath = cliCommandModulePath(filename)
        if (!relativePath) return {}

        const segments = relativePath.split("/")
        const basename = segments.at(-1)?.replace(/\.ts$/, "")
        const isIndex = basename === "index"
        const isSharedModule = basename === "shared"
        const parentDirectory = segments.at(-2)
        const commandNodes = []
        const nestedRegistrations = []
        const inlineRegistrations = []
        const importedBindings = new Map()
        const registeredModules = new Set()

        return {
          ImportDeclaration(node) {
            for (const specifier of node.specifiers) {
              importedBindings.set(
                specifier.local.name,
                resolveCommandModuleImport(filename, node.source.value)
              )
            }
          },
          NewExpression(node) {
            if (
              node.callee.type === "Identifier" &&
              node.callee.name === "Command"
            )
              commandNodes.push(node)
          },
          CallExpression(node) {
            if (node.callee.type !== "MemberExpression") return
            const method = memberName(node.callee)
            if (method === "addCommand") nestedRegistrations.push(node)
            if (method === "command") inlineRegistrations.push(node)
          },
          "Program:exit"(program) {
            if (isSharedModule) return

            const exportedCommands = exportedCommandBindings(program)
            const isCommandModule =
              isIndex || commandNodes.length > 0 || exportedCommands.length > 0

            for (const registration of inlineRegistrations) {
              reportCommandStructure(
                context,
                registration,
                "Declare each CLI command in its own module and register it from the group's index.ts."
              )
            }

            if (nestedRegistrations.length > 0 && !isIndex) {
              reportCommandStructure(
                context,
                nestedRegistrations[0],
                "Only a command group's index.ts may register child commands."
              )
            }

            if (!isCommandModule) return

            if (exportedCommands.length !== 1) {
              reportCommandStructure(
                context,
                exportedCommands[1] ?? program,
                "A command module must export exactly one command object."
              )
            }

            if (commandNodes.length > 1) {
              for (const command of commandNodes.slice(1)) {
                reportCommandStructure(
                  context,
                  command,
                  "A command module may define only one Commander command."
                )
              }
            }

            if (isIndex) {
              if (!parentDirectory || commandNodes.length !== 1) {
                reportCommandStructure(
                  context,
                  program,
                  "A command group's index.ts must define exactly one parent command."
                )
              } else if (commandName(commandNodes[0]) !== parentDirectory) {
                reportCommandStructure(
                  context,
                  commandNodes[0],
                  `The parent command in this index.ts must be named '${parentDirectory}'.`
                )
              }

              for (const registration of nestedRegistrations) {
                const child = registration.arguments[0]
                if (
                  child?.type !== "Identifier" ||
                  !importedBindings.has(child.name)
                ) {
                  reportCommandStructure(
                    context,
                    registration,
                    "Group indexes must add imported command objects, not define commands inline."
                  )
                } else {
                  const modulePath = importedBindings.get(child.name)
                  if (modulePath) registeredModules.add(modulePath)
                }
              }

              const expectedModules = siblingCommandModules(filename)
              for (const modulePath of expectedModules) {
                if (!registeredModules.has(modulePath)) {
                  reportCommandStructure(
                    context,
                    program,
                    `Import and register '${modulePath.replaceAll("\\", "/").split("/").at(-1)}' from this command group index.`
                  )
                }
              }
              return
            }

            if (nestedRegistrations.length > 0) return
            for (const command of commandNodes) {
              const actualName = commandName(command)
              if (actualName && actualName !== basename) {
                reportCommandStructure(
                  context,
                  command,
                  `The command in this file must be named '${basename}'.`
                )
              }
            }
          },
        }
      },
    },
    "tanstack-form-required": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Require TanStack Form for app-managed forms. A native form is allowed only with an action prop that references a server action and no client onSubmit handler.",
        },
      },
      create(context) {
        const useFormNames = new Set()
        const functionScopes = []

        function enterFunction(node) {
          functionScopes.push({ node, usesTanStackForm: false })
        }

        function leaveFunction() {
          functionScopes.pop()
        }

        return {
          ImportDeclaration(node) {
            if (node.source.value !== "@tanstack/react-form") return
            for (const specifier of node.specifiers) {
              if (
                specifier.type === "ImportSpecifier" &&
                specifier.imported.name === "useForm"
              ) {
                useFormNames.add(specifier.local.name)
              }
            }
          },
          FunctionDeclaration: enterFunction,
          "FunctionDeclaration:exit": leaveFunction,
          FunctionExpression: enterFunction,
          "FunctionExpression:exit": leaveFunction,
          ArrowFunctionExpression: enterFunction,
          "ArrowFunctionExpression:exit": leaveFunction,
          CallExpression(node) {
            if (
              node.callee.type === "Identifier" &&
              useFormNames.has(node.callee.name)
            ) {
              const currentScope = functionScopes.at(-1)
              if (currentScope) currentScope.usesTanStackForm = true
            }
          },
          JSXOpeningElement(node) {
            if (
              node.name.type !== "JSXIdentifier" ||
              node.name.name !== "form"
            ) {
              return
            }

            const currentScope = functionScopes.at(-1)
            if (currentScope?.usesTanStackForm || isServerActionForm(node)) {
              return
            }

            context.report({
              node: node.name,
              message:
                "Use @tanstack/react-form for app-managed forms. Native forms are allowed only for server actions via action={serverAction}, without a client onSubmit handler.",
            })
          },
        }
      },
    },
    "no-raw-jsx-anchor": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Require next/link in the Next.js apps. Preserve native anchors in the two Markdown renderers because they render content-provided links, and for the customer notification mailto handoff because it launches the user's email client.",
        },
        messages: {
          raw: "Use <Link /> from next/link for navigation and external URLs.",
        },
      },
      create(context) {
        const filename = (
          context.filename ??
          context.getFilename?.() ??
          ""
        ).replaceAll("\\", "/")
        const isMarkdownLinkRenderer = [
          "/apps/web/src/components/templates/template-readme.tsx",
          "/apps/web/src/lib/templates/safe-readme.tsx",
        ].some((suffix) => filename.endsWith(suffix))
        if (isMarkdownLinkRenderer) return {}

        return {
          JSXOpeningElement(node) {
            if (node.name.type !== "JSXIdentifier" || node.name.name !== "a")
              return

            const href = node.attributes.find(
              (attribute) =>
                attribute.type === "JSXAttribute" &&
                attribute.name.type === "JSXIdentifier" &&
                attribute.name.name === "href"
            )
            const hrefValue = href?.value
            if (
              filename.endsWith(
                "/apps/web/src/app/(marketing)/customers/page.tsx"
              ) &&
              hrefValue?.type === "Literal" &&
              typeof hrefValue.value === "string" &&
              hrefValue.value.startsWith("mailto:")
            )
              return

            context.report({ node: node.name, messageId: "raw" })
          },
        }
      },
    },
    "no-raw-react-effects": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          raw: "Move React effect synchronization into a purpose-specific hook under the app hooks directory.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.()
        if (
          !/(?:^|[/\\])apps[/\\](?:app|web)[/\\]/.test(filename) ||
          isWithinHooksDirectory(filename)
        )
          return {}
        return {
          CallExpression(node) {
            if (isReactEffectCall(context, node))
              context.report({ node, messageId: "raw" })
          },
        }
      },
    },
    "hooks-location": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          location:
            "Project-defined hooks that call hooks must live under the app hooks directory.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.()
        if (
          !/(?:^|[/\\])apps[/\\](?:app|web)[/\\]/.test(filename) ||
          isWithinHooksDirectory(filename)
        )
          return {}
        const check = (node, name) => {
          if (name && /^use[A-Z0-9]/.test(name) && hasHookCall(node))
            context.report({ node, messageId: "location" })
        }
        return {
          FunctionDeclaration(node) {
            check(node, node.id?.name)
          },
          VariableDeclarator(node) {
            if (
              ["ArrowFunctionExpression", "FunctionExpression"].includes(
                node.init?.type
              )
            )
              check(node.init, node.id?.name)
          },
          MethodDefinition(node) {
            if (node.kind !== "constructor") check(node.value, node.key?.name)
          },
          PropertyDefinition(node) {
            if (
              ["ArrowFunctionExpression", "FunctionExpression"].includes(
                node.value?.type
              )
            )
              check(node.value, node.key?.name)
          },
          Property(node) {
            if (
              node.method ||
              ["ArrowFunctionExpression", "FunctionExpression"].includes(
                node.value?.type
              )
            ) {
              check(node.value, node.key?.name)
            }
          },
        }
      },
    },
  },
}

function isServerActionForm(node) {
  let hasServerAction = false
  let hasClientSubmitHandler = false

  for (const attribute of node.attributes ?? []) {
    if (
      attribute.type !== "JSXAttribute" ||
      attribute.name.type !== "JSXIdentifier"
    )
      continue
    if (attribute.name.name === "onSubmit") hasClientSubmitHandler = true
    if (
      attribute.name.name === "action" &&
      attribute.value?.type === "JSXExpressionContainer" &&
      ["Identifier", "MemberExpression"].includes(
        attribute.value.expression.type
      )
    ) {
      hasServerAction = true
    }
  }

  return hasServerAction && !hasClientSubmitHandler
}

function reportMemberCount(context, node, maximum) {
  const actual = countMembers(node)
  if (actual > maximum) {
    context.report({
      node,
      message: `Type has ${actual} members; the maximum is ${maximum}. Compose smaller types instead.`,
    })
  }
}

export default plugin

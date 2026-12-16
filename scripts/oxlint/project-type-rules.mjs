import { existsSync, readdirSync } from "node:fs"
import { basename, dirname, resolve } from "node:path"

const ORPC_SOURCE_MARKER = "/packages/api/src/orpc/"
const MIDDLEWARE_FILENAME = /(?:^|[-_.])middleware(?:[-_.]|$)/i

function normalizedPath(path) {
  return path.replaceAll("\\", "/")
}

function orpcModuleLocation(filename) {
  const normalizedFilename = normalizedPath(filename)
  const markerIndex = normalizedFilename.lastIndexOf(ORPC_SOURCE_MARKER)
  if (markerIndex === -1) return null

  const relativePath = normalizedFilename.slice(
    markerIndex + ORPC_SOURCE_MARKER.length
  )
  return {
    relativePath,
    inMiddlewareDirectory:
      relativePath === "middleware" || relativePath.startsWith("middleware/"),
    inRoutesDirectory: relativePath.startsWith("routes/"),
    namedAsMiddleware: MIDDLEWARE_FILENAME.test(basename(relativePath)),
  }
}

function isOrpcBaseImport(filename, source) {
  if (!source.startsWith(".")) return false
  const importedPath = normalizedPath(
    resolve(dirname(filename), source).replace(/\.js$/, ".ts")
  )
  return importedPath.endsWith(`${ORPC_SOURCE_MARKER}base.ts`)
}

function isNamespaceBaseMember(receiver, bindings) {
  if (receiver.type !== "MemberExpression" || receiver.computed) return false
  if (receiver.object.type !== "Identifier") return false
  if (receiver.property.type !== "Identifier") return false
  return receiver.property.name === "base" && bindings.has(receiver.object.name)
}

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

function isAppRoutePage(filename) {
  const normalized = filename.replaceAll("\\", "/")
  return /(?:^|\/)apps\/app\/app\/(?:.*\/)?page\.(?:js|jsx|ts|tsx)$/.test(
    normalized
  )
}

const COMPONENT_MODULE =
  /(?:^|\/)apps\/(?:app\/components|web\/src\/components)\//

function isComponentModule(filename) {
  return COMPONENT_MODULE.test(filename.replaceAll("\\", "/"))
}

function isFunctionBinding(declarator) {
  const init = declarator.init
  return (
    declarator.id.type === "Identifier" &&
    (init?.type === "ArrowFunctionExpression" ||
      init?.type === "FunctionExpression")
  )
}

function declaredFunctionIdentifiers(statement) {
  const declaration =
    statement.type === "ExportNamedDeclaration" ||
    statement.type === "ExportDefaultDeclaration"
      ? statement.declaration
      : statement
  if (declaration?.type === "FunctionDeclaration") {
    return declaration.id ? [declaration.id] : []
  }
  if (declaration?.type !== "VariableDeclaration") return []
  return declaration.declarations
    .filter(isFunctionBinding)
    .map((declarator) => declarator.id)
}

function isPageNamedComponentName(name) {
  return /^[A-Z]/.test(name) && (name === "Page" || name.endsWith("Page"))
}

const NEXT_APP_ROUTE_COMPONENT_FILES =
  /(?:^|\/)(?:apps\/app\/app|apps\/web\/src\/app)\//
const APP_ROUTE_EXTENSIONS = new Set(["js", "jsx", "ts", "tsx"])
const WEB_ROUTE_EXTENSIONS = new Set(["js", "jsx", "ts", "tsx", "md", "mdx"])
const NEXT_APP_SPECIAL_FILES = new Set([
  "page",
  "layout",
  "template",
  "default",
  "loading",
  "error",
  "global-error",
  "not-found",
  "forbidden",
  "unauthorized",
  "route",
  "robots",
  "manifest",
  "sitemap",
])
// `global-not-found` requires experimental.globalNotFound, which neither app enables.

function isNextAppRouteComponentFile(filename) {
  const normalized = filename.replaceAll("\\", "/")
  if (!NEXT_APP_ROUTE_COMPONENT_FILES.test(normalized)) return false
  const file = normalized.slice(normalized.lastIndexOf("/") + 1)
  const extension = file.slice(file.lastIndexOf(".") + 1)
  const allowedExtensions = normalized.includes("/apps/web/src/app/")
    ? WEB_ROUTE_EXTENSIONS
    : APP_ROUTE_EXTENSIONS
  if (!allowedExtensions.has(extension)) return false
  const stem = file.slice(0, -(extension.length + 1))
  if (NEXT_APP_SPECIAL_FILES.has(stem)) return true
  if (/^icon\d*$/.test(stem) || /^apple-icon\d*$/.test(stem)) return true
  if (/^(?:opengraph-image|twitter-image)\d*$/.test(stem)) return true
  return false
}

function isUseClientDirective(program) {
  if (
    program.directives?.some(
      (directive) => directive.value?.value === "use client"
    )
  ) {
    return true
  }
  const first = program.body?.[0]
  return (
    first?.type === "ExpressionStatement" &&
    first.expression?.type === "Literal" &&
    first.expression.value === "use client"
  )
}

function isImportedView(source, specifier, isClientCompanion, importKind) {
  if (!isClientCompanion || importKind === "type") return false
  if (
    !(source?.startsWith("@/components/") || source?.includes("/components/"))
  ) {
    return false
  }
  return ["ImportDefaultSpecifier", "ImportSpecifier"].includes(specifier.type)
}

function importsComponentSource(source) {
  return source?.startsWith("@/components/") || source?.includes("/components/")
}

function isRuntimeImportSpecifier(node, specifier) {
  return node.importKind !== "type" && specifier.importKind !== "type"
}

function exportName(node) {
  return node?.name ?? node?.value ?? ""
}

function asyncFunction(node) {
  return (
    node &&
    [
      "FunctionDeclaration",
      "FunctionExpression",
      "ArrowFunctionExpression",
    ].includes(node.type) &&
    node.async
  )
}

function resolveLocalFunction(name, bindings, visited = new Set()) {
  if (!name || visited.has(name)) return null
  visited.add(name)
  const binding = bindings.get(name)
  if (!binding) return null
  if (binding.node?.type === "Identifier") {
    return resolveLocalFunction(binding.node.name, bindings, visited)
  }
  if (!asyncFunction(binding.node)) return null
  return {
    node: binding.node,
    name: binding.node.id?.name ?? binding.name,
  }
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

// The only runtime import() this rule admits is the operator-supplied module
// loader in apps/deesse-drizzle-adapter/src/cli.ts. The contract: one call, on
// the local path passed with --config or --plugins, and no other use. The match
// is by statement shape inside loadContributions, not by file, so any other
// import() in that file is still reported.
function isCallerSuppliedCliModuleImport(context, node) {
  const filename = (
    context.filename ??
    context.getFilename?.() ??
    ""
  ).replaceAll("\\", "/")
  if (!filename.endsWith("/apps/deesse-drizzle-adapter/src/cli.ts"))
    return false

  const variable = node.parent?.parent
  if (
    node.parent?.type !== "AwaitExpression" ||
    variable?.type !== "VariableDeclarator" ||
    variable.parent?.type !== "VariableDeclaration" ||
    variable.parent.declarations?.length !== 1 ||
    variable.id?.type !== "Identifier" ||
    variable.id.name !== "pluginModule" ||
    variable.init !== node.parent
  )
    return false

  const source = node.source
  if (
    source?.type !== "MemberExpression" ||
    source.computed ||
    source.property?.type !== "Identifier" ||
    source.property.name !== "href" ||
    source.object?.type !== "CallExpression" ||
    source.object.callee?.type !== "Identifier" ||
    source.object.callee.name !== "pathToFileURL" ||
    source.object.arguments?.length !== 1 ||
    source.object.arguments[0]?.type !== "Identifier" ||
    source.object.arguments[0].name !== "modulePath"
  )
    return false

  let current = variable.parent
  while (current && current.type !== "FunctionDeclaration")
    current = current.parent
  return (
    current?.id?.name === "loadContributions" &&
    current.parent?.type === "Program" &&
    current.body?.body?.[2] === variable.parent
  )
}

function commandName(node) {
  const argument = node.arguments?.[0]
  if (argument?.type === "Literal" && typeof argument.value === "string")
    return argument.value
  if (argument?.type === "ObjectExpression") {
    const name = argument.properties.find(
      (property) =>
        property.type === "Property" &&
        !property.computed &&
        (property.key.name ?? property.key.value) === "name"
    )?.value
    return name?.type === "Literal" && typeof name.value === "string"
      ? name.value
      : null
  }
  return null
}

function commandBuilderCall(expression) {
  let current = expression
  while (
    current?.type === "CallExpression" &&
    current.callee.type === "MemberExpression"
  ) {
    current = current.callee.object
  }
  return current?.type === "CallExpression" ? current : null
}

function isProjectCommandCall(expression, importedBindings, utilityPath) {
  const call = commandBuilderCall(expression)
  if (call?.callee.type !== "Identifier") return false
  const binding = importedBindings.get(call.callee.name)
  return (
    binding?.importedName === "command" &&
    binding.modulePath === utilityPath &&
    !binding.typeOnly
  )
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
  let modulePath
  if (source.startsWith(".")) {
    modulePath = resolve(dirname(filename), source)
  } else if (source.startsWith("@/")) {
    const normalizedFilename = filename.replaceAll("\\", "/")
    const sourceMarker = "/apps/cli/src/"
    const markerIndex = normalizedFilename.lastIndexOf(sourceMarker)
    if (markerIndex === -1) return null
    const sourceRoot = normalizedFilename.slice(
      0,
      markerIndex + sourceMarker.length - 1
    )
    modulePath = resolve(sourceRoot, source.slice(2))
  } else {
    return null
  }
  return modulePath.replace(/\.(?:[cm]?js)$/, ".ts")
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

const GLOBAL_FETCH_OBJECTS = new Set(["globalThis", "window", "self"])

function isLocalBinding(variable) {
  return Boolean(variable?.defs?.length)
}

function isPropertyNamePosition(node) {
  const parent = node.parent
  if (!parent) return false
  if (
    parent.type === "MemberExpression" &&
    parent.property === node &&
    !parent.computed
  )
    return true
  return (
    (parent.type === "Property" ||
      parent.type === "PropertyDefinition" ||
      parent.type === "MethodDefinition") &&
    parent.key === node &&
    !parent.computed &&
    !parent.shorthand
  )
}

function isAmbientFetchReference(context, node) {
  const scope = context.sourceCode?.getScope?.(node) ?? context.getScope?.()
  if (node.type === "Identifier") {
    if (node.name !== "fetch") return false
    if (node.parent?.type?.startsWith("TS")) return false
    if (isPropertyNamePosition(node)) return false
    return !isLocalBinding(resolveVariable(scope, "fetch"))
  }
  if (memberName(node) !== "fetch") return false
  return (
    node.object.type === "Identifier" &&
    GLOBAL_FETCH_OBJECTS.has(node.object.name) &&
    !isLocalBinding(resolveVariable(scope, node.object.name))
  )
}

const plugin = {
  meta: { name: "project-type-rules", version: "1.0.0" },
  rules: {
    "no-runtime-dynamic-import": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          dynamic:
            "Runtime dynamic import() is not allowed in application and package source (apps/*/src, apps/*/app, apps/*/lib, packages/*/src). Use a static import, or a lazy factory in the owning package.",
        },
      },
      create(context) {
        return {
          ImportExpression(node) {
            if (!isCallerSuppliedCliModuleImport(context, node))
              context.report({ node, messageId: "dynamic" })
          },
        }
      },
    },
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
    "orpc-middleware-location": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Keep reusable oRPC middleware modules in packages/api/src/orpc/middleware/.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        const location = orpcModuleLocation(filename)
        if (!location || location.inMiddlewareDirectory) return {}

        if (location.namedAsMiddleware) {
          return {
            Program(node) {
              context.report({
                node,
                message:
                  "Reusable oRPC middleware modules must live in packages/api/src/orpc/middleware/.",
              })
            },
          }
        }

        if (location.inRoutesDirectory) return {}

        const baseBindings = new Set()
        const baseNamespaceBindings = new Set()
        return {
          ImportDeclaration(node) {
            if (!isOrpcBaseImport(filename, node.source.value)) return
            for (const specifier of node.specifiers) {
              if (specifier.type === "ImportNamespaceSpecifier") {
                baseNamespaceBindings.add(specifier.local.name)
              } else if (
                specifier.type === "ImportSpecifier" &&
                (specifier.imported.name ?? specifier.imported.value) === "base"
              ) {
                baseBindings.add(specifier.local.name)
              }
            }
          },
          CallExpression(node) {
            const callee = node.callee
            if (callee.type !== "MemberExpression") return
            if (callee.computed) return
            const receiver = callee.object
            const isImportedBase =
              receiver.type === "Identifier" && baseBindings.has(receiver.name)
            const isNamespaceBase = isNamespaceBaseMember(
              receiver,
              baseNamespaceBindings
            )
            if (!isImportedBase && !isNamespaceBase) return
            if (!["middleware", "use"].includes(callee.property.name)) return

            context.report({
              node,
              message:
                "Reusable oRPC middleware declarations must live in packages/api/src/orpc/middleware/.",
            })
          },
        }
      },
    },
    "cli-command-structure": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Require leaf commands to use the project command() utility, and keep Commander construction in group indexes that register every leaf.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        const relativePath = cliCommandModulePath(filename)
        if (!relativePath) return {}

        const segments = relativePath.split("/")
        const basename = segments.at(-1)?.replace(/\.ts$/, "")
        const isIndexFile = basename === "index"
        const isSharedModule = basename === "shared"
        const parentDirectory = segments.at(-2)
        const isGroupLeafFile =
          !isIndexFile &&
          !isSharedModule &&
          existsSync(resolve(dirname(filename), "index.ts"))
        const commandNodes = []
        const newExpressions = []
        const nestedRegistrations = []
        const inlineRegistrations = []
        const actionCalls = []
        const callExpressions = []
        const importedBindings = new Map()
        const registeredModules = new Set()
        const normalizedFilename = filename.replaceAll("\\", "/")
        const commandsMarker = "/apps/cli/src/commands/"
        const commandsMarkerIndex =
          normalizedFilename.lastIndexOf(commandsMarker)
        const utilityPath =
          commandsMarkerIndex === -1
            ? null
            : resolve(
                normalizedFilename.slice(0, commandsMarkerIndex),
                "apps/cli/src/lib/command.ts"
              )

        return {
          ImportDeclaration(node) {
            for (const specifier of node.specifiers) {
              importedBindings.set(specifier.local.name, {
                modulePath: resolveCommandModuleImport(
                  filename,
                  node.source.value
                ),
                importedName:
                  specifier.type === "ImportSpecifier"
                    ? (specifier.imported.name ?? specifier.imported.value)
                    : null,
                typeOnly:
                  node.importKind === "type" || specifier.importKind === "type",
                source: node.source.value,
              })
            }
          },
          NewExpression(node) {
            newExpressions.push(node)
          },
          CallExpression(node) {
            callExpressions.push(node)
            if (node.callee.type !== "MemberExpression") return
            const method = memberName(node.callee)
            if (method === "addCommand") nestedRegistrations.push(node)
            if (method === "command") inlineRegistrations.push(node)
            if (method === "action") actionCalls.push(node)
          },
          "Program:exit"(program) {
            if (isSharedModule) return

            for (const expression of newExpressions) {
              if (
                expression.callee.type === "Identifier" &&
                (expression.callee.name === "Command" ||
                  (importedBindings.get(expression.callee.name)?.source ===
                    "commander" &&
                    importedBindings.get(expression.callee.name)
                      ?.importedName === "Command"))
              ) {
                commandNodes.push(expression)
              }
            }

            const exportedCommands = exportedCommandBindings(program)
            const isIndex =
              isIndexFile &&
              commandNodes.length > 0 &&
              exportedCommands.length === 1
            const projectCommandExports = []
            for (const statement of program.body ?? []) {
              if (statement.type !== "ExportNamedDeclaration") continue
              const declaration = statement.declaration
              if (declaration?.type !== "VariableDeclaration") continue
              for (const declarator of declaration.declarations) {
                if (
                  declarator.id.type === "Identifier" &&
                  isProjectCommandCall(
                    declarator.init,
                    importedBindings,
                    utilityPath
                  )
                ) {
                  projectCommandExports.push(declarator)
                }
              }
            }
            const projectCommandCalls = callExpressions.filter((call) =>
              isProjectCommandCall(call, importedBindings, utilityPath)
            )
            const isCommandModule =
              isIndex ||
              isGroupLeafFile ||
              commandNodes.length > 0 ||
              exportedCommands.length > 0 ||
              projectCommandCalls.length > 0 ||
              actionCalls.length > 0
            const isLeaf =
              !isIndex &&
              (isGroupLeafFile ||
                commandNodes.length > 0 ||
                exportedCommands.length > 0 ||
                projectCommandCalls.length > 0 ||
                actionCalls.length > 0)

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

            if (isLeaf) {
              for (const [localName, binding] of importedBindings) {
                if (
                  binding.source === "commander" &&
                  binding.importedName === "Command"
                ) {
                  const importNode = (program.body ?? []).find(
                    (statement) =>
                      statement.type === "ImportDeclaration" &&
                      statement.specifiers.some(
                        (item) => item.local.name === localName
                      )
                  )
                  reportCommandStructure(
                    context,
                    importNode,
                    "Command leafs must use the shared command() utility, not import Command from commander."
                  )
                }
              }
              for (const actionCall of actionCalls) {
                reportCommandStructure(
                  context,
                  actionCall,
                  "Command leafs must use the shared command() utility and must not register Commander actions directly."
                )
              }
              for (const command of commandNodes) {
                reportCommandStructure(
                  context,
                  command,
                  "Command leafs must create their command through the shared command() utility."
                )
              }
              if (projectCommandExports.length !== 1) {
                reportCommandStructure(
                  context,
                  exportedCommands[0] ?? program,
                  "A command leaf must export exactly one command created by the shared command() utility."
                )
              }
              for (const exported of projectCommandExports) {
                if (!/Command$/.test(exported.id.name)) {
                  reportCommandStructure(
                    context,
                    exported,
                    "Export the shared command() result from a binding ending in 'Command'."
                  )
                }
                const call = commandBuilderCall(exported.init)
                const actualName = call && commandName(call)
                if (actualName && actualName !== basename) {
                  reportCommandStructure(
                    context,
                    call,
                    `The command in this file must be named '${basename}'.`
                  )
                }
              }
            }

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
                  const modulePath = importedBindings.get(
                    child.name
                  )?.modulePath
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
    "no-ambient-fetch": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          ambient:
            "Apps must not reference fetch directly, whether called, assigned, passed or aliased. Call a typed client from a workspace package (for example @workspace/api/client/web or @workspace/api/client/session) instead.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.()
        if (!/(?:^|[/\\])apps[/\\](?:app|web)[/\\]/.test(filename)) return {}
        const report = (node) => {
          if (isAmbientFetchReference(context, node))
            context.report({ node, messageId: "ambient" })
        }
        return {
          Identifier: report,
          MemberExpression: report,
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
    "no-render-components-in-route-tree": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Keep arbitrary React render components out of non-conventional Next.js App Router files. A route-local client.tsx may wire interactions to imported components, and providers.tsx may compose imported providers; reusable views belong in components/.",
        },
        messages: {
          render:
            "Non-conventional App Router modules must not render or re-export React components. Move the view to the existing components architecture and keep route orchestration in a native route module or non-rendering helper.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        if (
          !NEXT_APP_ROUTE_COMPONENT_FILES.test(
            filename.replaceAll("\\", "/")
          ) ||
          isNextAppRouteComponentFile(filename)
        )
          return {}

        const normalizedFilename = filename.replaceAll("\\", "/")
        const isClientCompanion =
          normalizedFilename.endsWith("/client.tsx") ||
          normalizedFilename.endsWith("/client.jsx")
        const isProviderStack =
          normalizedFilename.endsWith("/providers.tsx") ||
          normalizedFilename.endsWith("/providers.jsx")
        const importedViews = new Set()
        const importedComponents = new Set()
        const importedProviders = new Set()
        let hasUseClientDirective = false
        const reactObjects = new Set()
        const renderFactories = new Set()
        return {
          Program(node) {
            hasUseClientDirective = isUseClientDirective(node)
          },
          ImportDeclaration(node) {
            const source = node.source?.value
            for (const specifier of node.specifiers ?? []) {
              if (
                importsComponentSource(source) &&
                isRuntimeImportSpecifier(node, specifier) &&
                ["ImportDefaultSpecifier", "ImportSpecifier"].includes(
                  specifier.type
                )
              ) {
                importedComponents.add(specifier.local.name)
              }
              if (
                isImportedView(
                  source,
                  specifier,
                  isClientCompanion,
                  node.importKind
                )
              ) {
                importedViews.add(specifier.local.name)
              }
              if (
                isProviderStack &&
                ["ImportDefaultSpecifier", "ImportSpecifier"].includes(
                  specifier.type
                ) &&
                (/Provider$/.test(specifier.local.name) ||
                  specifier.local.name === "AnalyticsConsent")
              ) {
                importedProviders.add(specifier.local.name)
              }
              if (
                source === "react" &&
                ["ImportDefaultSpecifier", "ImportNamespaceSpecifier"].includes(
                  specifier.type
                )
              )
                reactObjects.add(specifier.local.name)
              if (
                source === "react" &&
                specifier.type === "ImportSpecifier" &&
                (specifier.imported?.name ?? specifier.imported?.value) ===
                  "createElement"
              )
                renderFactories.add(specifier.local.name)
              if (
                source === "react/jsx-runtime" &&
                specifier.type === "ImportSpecifier" &&
                ["jsx", "jsxs", "jsxDEV"].includes(
                  specifier.imported?.name ?? specifier.imported?.value
                )
              )
                renderFactories.add(specifier.local.name)
            }
          },
          VariableDeclarator(node) {
            if (node.id.type === "Identifier") {
              const initializer = node.init
              if (
                initializer?.type === "Identifier" &&
                importedComponents.has(initializer.name)
              ) {
                importedComponents.add(node.id.name)
              }
              if (
                initializer?.type === "Identifier" &&
                renderFactories.has(initializer.name)
              )
                renderFactories.add(node.id.name)
              if (
                initializer?.type === "MemberExpression" &&
                !initializer.computed &&
                initializer.property?.name === "createElement" &&
                initializer.object?.type === "Identifier" &&
                reactObjects.has(initializer.object.name)
              )
                renderFactories.add(node.id.name)
              if (
                initializer?.type === "CallExpression" &&
                initializer.callee?.type === "Identifier" &&
                initializer.callee.name === "require" &&
                initializer.arguments?.[0]?.value === "react"
              )
                reactObjects.add(node.id.name)
            }
          },
          ExportNamedDeclaration(node) {
            if (node.exportKind === "type" || node.isTypeOnly) return
            const source = node.source?.value
            if (importsComponentSource(source)) {
              const specifiers = node.specifiers ?? []
              if (
                specifiers.length === 0 ||
                specifiers.some((specifier) => {
                  const name = exportName(specifier.exported)
                  return name === "default" || /^[A-Z]/.test(name)
                })
              ) {
                context.report({ node, messageId: "render" })
                return
              }
            }
            if (
              (node.specifiers ?? []).some((specifier) =>
                importedComponents.has(exportName(specifier.local))
              )
            ) {
              context.report({ node, messageId: "render" })
            }
          },
          ExportAllDeclaration(node) {
            if (
              node.exportKind !== "type" &&
              importsComponentSource(node.source?.value)
            ) {
              context.report({ node, messageId: "render" })
            }
          },
          ExportDefaultDeclaration(node) {
            if (
              node.declaration?.type === "Identifier" &&
              importedComponents.has(node.declaration.name)
            ) {
              context.report({ node, messageId: "render" })
            }
          },
          JSXElement(node) {
            const name = node.openingElement?.name
            if (
              isClientCompanion &&
              hasUseClientDirective &&
              name?.type === "JSXIdentifier" &&
              importedViews.has(name.name)
            )
              return
            if (
              isProviderStack &&
              hasUseClientDirective &&
              name?.type === "JSXIdentifier" &&
              importedProviders.has(name.name)
            )
              return
            context.report({ node, messageId: "render" })
          },
          JSXFragment(node) {
            context.report({ node, messageId: "render" })
          },
          CallExpression(node) {
            const callee = node.callee
            const isFactory =
              (callee.type === "Identifier" &&
                renderFactories.has(callee.name)) ||
              (callee.type === "MemberExpression" &&
                !callee.computed &&
                callee.property?.name === "createElement" &&
                callee.object?.type === "Identifier" &&
                reactObjects.has(callee.object.name))
            if (isFactory) context.report({ node, messageId: "render" })
          },
        }
      },
    },
    "no-page-named-component": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Forbid top-level UI components named Page or ending in Page inside apps/app and apps/web components directories. Page screens belong to the Next.js route that renders them. Types and non-component functions are not checked.",
        },
        messages: {
          name: "Components in components/ must not be named Page or end with Page. Move the screen into its Next.js route.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        if (!isComponentModule(filename)) return {}

        return {
          Program(program) {
            for (const statement of program.body ?? []) {
              for (const identifier of declaredFunctionIdentifiers(statement)) {
                if (isPageNamedComponentName(identifier.name)) {
                  context.report({ node: identifier, messageId: "name" })
                }
              }
            }
          },
        }
      },
    },
    "next-page-component-name": {
      meta: {
        type: "problem",
        schema: [],
        docs: {
          description:
            "Require async default components declared in dashboard App Router page files, or resolved through local top-level function/arrow bindings and identifier aliases, to be named Page. Same-file declarations exported separately are resolved; imported bindings and module re-exports are outside this syntax-only rule's scope.",
        },
        messages: {
          name: "Async default page components must be named Page.",
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? ""
        if (!isAppRoutePage(filename)) return {}

        return {
          Program(program) {
            const localFunctions = new Map()
            const defaultExports = []

            for (const statement of program.body ?? []) {
              const declaration =
                statement.type === "ExportNamedDeclaration"
                  ? statement.declaration
                  : statement

              if (
                declaration?.type === "FunctionDeclaration" &&
                declaration.id
              ) {
                localFunctions.set(declaration.id.name, {
                  node: declaration,
                  name: declaration.id.name,
                })
              } else if (declaration?.type === "VariableDeclaration") {
                for (const declarator of declaration.declarations) {
                  if (declarator.id.type === "Identifier") {
                    localFunctions.set(declarator.id.name, {
                      node: declarator.init,
                      name: declarator.id.name,
                    })
                  }
                }
              }

              if (statement.type === "ExportDefaultDeclaration") {
                defaultExports.push({
                  node: statement.declaration,
                  localName:
                    statement.declaration.type === "Identifier"
                      ? statement.declaration.name
                      : null,
                })
              } else if (
                statement.type === "ExportNamedDeclaration" &&
                statement.source == null
              ) {
                for (const specifier of statement.specifiers ?? []) {
                  if (
                    (specifier.exported.name ?? specifier.exported.value) ===
                    "default"
                  ) {
                    defaultExports.push({
                      node: specifier,
                      localName: specifier.local.name ?? specifier.local.value,
                    })
                  }
                }
              }
            }

            for (const exported of defaultExports) {
              const component = exported.localName
                ? resolveLocalFunction(exported.localName, localFunctions)
                : asyncFunction(exported.node)
                  ? {
                      node: exported.node,
                      name: exported.node.id?.name ?? null,
                    }
                  : null

              if (component && component.name !== "Page") {
                context.report({ node: exported.node, messageId: "name" })
              }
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

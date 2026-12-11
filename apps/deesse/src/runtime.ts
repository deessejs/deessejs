import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { cimd } from "@better-auth/cimd"
import { mcp } from "@better-auth/mcp"
import { createRouterClient } from "@orpc/server"
import { RPCHandler } from "@orpc/server/fetch"
import { bearer, deviceAuthorization, jwt } from "better-auth/plugins"
import { Hono, type Context, type Env, type Handler } from "hono"
import { DEESSE_AUTH_PATH, pathFromBaseURL as baseURLPathname, resolveDeesseIssuer, resolveDeessePaths } from "./paths.js"
import type { AnyPlugin, AnyRouter, ApiRouter, BetterAuthInstance, BetterAuthOptions, ComposedBetterAuthOptions, DeesseApiOptions, DeesseAuthPluginOptions, DeesseBetterAuthOptions, DeesseDatabaseAdapterContract, DeesseDatabaseSchema, DeesseFieldDefinition, DeesseInstance, DeesseModelDefinition, DeesseServerApi, PluginContribution, PluginOutputRegistry } from "./types.js"
import type { DeesseMountOptions, RuntimeOptions } from "./runtime-types.js"

function orderedPlugins<TPlugin extends AnyPlugin>(plugins: readonly TPlugin[]): readonly TPlugin[] {
  const byId = new Map<string, TPlugin>()
  for (const item of plugins) {
    if (byId.has(item.id)) throw new Error(`Duplicate Deesse plugin id: ${item.id}`)
    byId.set(item.id, item)
  }

  const ordered: TPlugin[] = []
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const visit = (item: RuntimePlugin): void => {
    if (visited.has(item.id)) return
    if (visiting.has(item.id)) throw new Error(`Deesse plugin dependency cycle at: ${item.id}`)
    visiting.add(item.id)
    const requiredPlugins = "requires" in item.definition ? item.definition.requires : undefined
    for (const required of requiredPlugins ?? []) {
      const dependency = byId.get(required)
      if (!dependency) throw new Error(`Plugin ${item.id} requires missing plugin ${required}`)
      visit(dependency)
    }
    visiting.delete(item.id)
    visited.add(item.id)
    ordered.push(item)
  }
  for (const item of plugins) visit(item)
  return ordered
}

function parsePluginArgs(item: AnyPlugin): unknown {
  if (!("args" in item)) return undefined
  const schema = "args" in item.definition ? item.definition.args : undefined
  if (!schema) throw new Error(`Plugin ${item.id} has args but no Zod schema`)
  return schema.parse(item.args)
}

function contributionOf(item: AnyPlugin, parsedArgs: unknown): PluginContribution {
  const handler = item.definition.handler as unknown as (args?: unknown) => PluginContribution
  return "args" in item ? handler(parsedArgs) : handler()
}

function composeDatabaseSchema(contributions: readonly { item: RuntimePlugin; contribution: PluginContribution }[]): DeesseDatabaseSchema {
  const models: DeesseDatabaseSchema = {}
  for (const { item, contribution } of contributions) {
    for (const [modelName, model] of Object.entries(contribution.database?.schema ?? {})) {
      if (models[modelName]) throw new Error(`Plugin ${item.id} contributes duplicate database model: ${modelName}`)
      validateModel(item.id, modelName, model)
      models[modelName] = model
    }
  }
  return models
}


function validateModel(pluginId: string, modelName: string, model: DeesseModelDefinition): void {
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(modelName)) throw new Error(`Plugin ${pluginId} declares an invalid model name: ${modelName}`)
  if ("id" in model.fields) throw new Error(`Plugin ${pluginId} model ${modelName} cannot declare reserved field id`)
  for (const [fieldName, field] of Object.entries(model.fields)) validateField(pluginId, modelName, fieldName, field)
  for (const index of model.indexes ?? []) validateIndex(pluginId, modelName, model, index.fields)
}

function validateField(pluginId: string, modelName: string, fieldName: string, field: DeesseFieldDefinition): void {
  const prefix = `Plugin ${pluginId} model ${modelName} field ${fieldName}`
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(fieldName)) throw new Error(`Plugin ${pluginId} model ${modelName} has invalid field: ${fieldName}`)
  if (!["string", "text", "integer", "boolean", "timestamp", "date", "json"].includes(field.type)) throw new Error(`${prefix} has an unsupported type`)
  if (field.default === null) throw new Error(`${prefix} uses null as a default`)
  if (field.nullable !== undefined && typeof field.nullable !== "boolean") throw new Error(`${prefix} has invalid nullable setting`)
  if (field.unique !== undefined && typeof field.unique !== "boolean") throw new Error(`${prefix} has invalid unique setting`)
  if (field.columnName !== undefined && typeof field.columnName !== "string") throw new Error(`${prefix} has invalid columnName`)
  if ("default" in field && !defaultMatchesType(field, field.default)) throw new Error(`${prefix} has an invalid default`)
}

function defaultMatchesType(field: DeesseFieldDefinition, value: unknown): boolean {
  switch (field.type) {
    case "string":
    case "text":
      return typeof value === "string"
    case "integer":
      return typeof value === "number" && Number.isInteger(value) && value >= -2147483648 && value <= 2147483647
    case "boolean":
      return typeof value === "boolean"
    case "timestamp":
      return typeof value === "string" && !Number.isNaN(Date.parse(value))
    case "date":
      return typeof value === "string" && validCalendarDate(value)
    case "json":
      return isJsonValue(value)
  }
}

function validateIndex(pluginId: string, modelName: string, model: DeesseModelDefinition, fields: readonly string[]): void {
  if (!fields.length) throw new Error(`Plugin ${pluginId} model ${modelName} declares an empty index`)
  const unknownField = fields.find((fieldName) => !(fieldName in model.fields))
  if (unknownField) throw new Error(`Plugin ${pluginId} model ${modelName} index references unknown field: ${unknownField}`)
}

function validCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function isJsonValue(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true
  if (typeof value === "number") return Number.isFinite(value)
  if (typeof value !== "object" || seen.has(value)) return false
  seen.add(value)
  const valid = Array.isArray(value)
    ? value.every((item) => isJsonValue(item, seen))
    : (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null) &&
      Object.values(value).every((item) => isJsonValue(item, seen))
  seen.delete(value)
  return valid
}

function directApiClient(client: object): object {
  return new Proxy(client, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver) as unknown
      if (typeof value === "function") {
        return (options: { input: unknown; headers: HeadersInit; request?: Request }) =>
          value(options.input, { context: { headers: options.headers, request: options.request } })
      }
      return value && typeof value === "object" ? directApiClient(value) : value
    },
  })
}

function pathFromBaseURL(baseURL: BetterAuthOptions["baseURL"]): string | undefined {
  const configuredURL = typeof baseURL === "string"
    ? baseURL
    : baseURL && "fallback" in baseURL ? baseURL.fallback : undefined
  if (!configuredURL) return undefined
  return baseURLPathname(configuredURL)
}

function mcpAuthPlugins(
  configuration: RuntimeOptions["auth"]["mcp"],
  hasJwtIssuer: boolean,
): BetterAuthPlugin[] {
  if (!configuration) return []

  const { options, cimd: cimdOptions } = configuration
  if (!options.resource || !options.loginPage || !options.consentPage) {
    throw new Error("MCP auth requires a resource, loginPage, and consentPage")
  }
  if (typeof cimdOptions.fetchClientMetadataResource !== "function") {
    throw new Error("MCP auth requires a CIMD metadata resource fetcher")
  }
  if (!hasJwtIssuer) {
    throw new Error("MCP auth requires auth.jwt and either a configured publicOrigin or an explicit jwt.jwt.issuer")
  }

  return [mcp(options), cimd(cimdOptions)]
}

function authOptionPlugins<TAuth extends DeesseBetterAuthOptions>(auth: TAuth, issuer: string | undefined): {
  plugins: BetterAuthPlugin[]
  options: Omit<TAuth, keyof DeesseAuthPluginOptions | "plugins">
} {
  const {
    jwt: jwtOptions,
    mcp: mcpConfiguration,
    deviceAuthorization: deviceAuthorizationOptions,
    bearer: bearerOptions,
    apiKey: apiKeyPlugin,
    plugins: configuredPlugins,
    ...options
  } = auth

  if (jwtOptions?.jwt?.issuer !== undefined && issuer !== undefined && jwtOptions.jwt.issuer !== issuer) {
    throw new Error(`Better Auth JWT issuer must match the configured Deesse issuer ${issuer}`)
  }
  const resolvedJwtOptions = jwtOptions && issuer
    ? { ...jwtOptions, jwt: { ...jwtOptions.jwt, issuer } }
    : jwtOptions

  const plugins: BetterAuthPlugin[] = [
    ...(resolvedJwtOptions ? [jwt(resolvedJwtOptions)] : []),
    ...mcpAuthPlugins(mcpConfiguration, Boolean(resolvedJwtOptions && issuer)),
    ...(deviceAuthorizationOptions ? [deviceAuthorization(deviceAuthorizationOptions)] : []),
    ...(bearerOptions ? [bearer(bearerOptions)] : []),
  ]
  if (apiKeyPlugin) {
    if (apiKeyPlugin.id !== "api-key") throw new Error("auth.apiKey must be a native Better Auth api-key plugin")
    plugins.push(apiKeyPlugin)
  }

  return { plugins: [...plugins, ...(configuredPlugins ?? [])], options }
}

function issuerProtocol(issuer: string): "http" | "https" {
  const protocol = new URL(issuer).protocol
  if (protocol === "http:") return "http"
  if (protocol === "https:") return "https"
  throw new Error(`Unsupported Deesse issuer protocol: ${protocol}`)
}

function validateExplicitIssuer(issuer: string): string {
  const url = new URL(issuer)
  const isHttpIssuer = url.protocol === "http:" || url.protocol === "https:"
  if (!isHttpIssuer) {
    throw new Error("Better Auth JWT issuer must be an HTTP or HTTPS URL without credentials, query, or fragment")
  }
  if (url.username || url.password) {
    throw new Error("Better Auth JWT issuer must be an HTTP or HTTPS URL without credentials, query, or fragment")
  }
  if (url.search || url.hash) {
    throw new Error("Better Auth JWT issuer must be an HTTP or HTTPS URL without credentials, query, or fragment")
  }
  return issuer
}

function withIssuerProtocol<TOptions extends BetterAuthOptions>(options: TOptions, issuer: string | undefined): TOptions {
  const baseURL = options.baseURL
  if (!issuer || !baseURL || typeof baseURL !== "object") return options
  return { ...options, baseURL: { ...baseURL, protocol: issuerProtocol(issuer) } } as TOptions
}

function assertUniqueAuthPluginIds(plugins: readonly BetterAuthPlugin[]): void {
  const pluginIds = new Set<string>()
  for (const authPlugin of plugins) {
    if (pluginIds.has(authPlugin.id)) throw new Error(`Duplicate Better Auth plugin id: ${authPlugin.id}`)
    pluginIds.add(authPlugin.id)
  }
}

function assertAuthPath(options: BetterAuthOptions, authPath: string, injected: boolean): void {
  const baseURLPath = pathFromBaseURL(options.baseURL)
  if (options.basePath !== undefined && options.basePath !== authPath) {
    throw new Error(`Better Auth basePath must match Deesse auth path ${authPath}`)
  }
  if (baseURLPath !== undefined && baseURLPath !== authPath) {
    throw new Error(`Better Auth baseURL path must match Deesse auth path ${authPath}`)
  }
  if (injected && authPath !== DEESSE_AUTH_PATH && options.baseURL === undefined) {
    throw new Error(`Injected Better Auth instance needs an explicit baseURL for Deesse auth path ${authPath}`)
  }
  if (!injected && authPath !== DEESSE_AUTH_PATH && options.baseURL === undefined) {
    throw new Error(`Custom Deesse auth path ${authPath} needs an explicit Better Auth baseURL`)
  }
}

export function createRuntime<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions,
  const TPlugins extends readonly AnyPlugin[],
>(options: RuntimeOptions<TDatabase, TAuth, TApi, TPlugins>): DeesseInstance<
  TDatabase,
  BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>>,
  ApiRouter<TApi, TPlugins>,
  TPlugins
> {
  const paths = resolveDeessePaths(options.paths)
  const configuredIssuer = options.publicOrigin
    ? resolveDeesseIssuer(options.publicOrigin, paths.auth)
    : undefined
  const explicitIssuer = options.auth.jwt?.jwt?.issuer
  const issuer = configuredIssuer ?? (explicitIssuer === undefined ? undefined : validateExplicitIssuer(explicitIssuer))
  assertAuthPath(options.auth, paths.auth, false)
  if (options.authInstance) assertAuthPath(options.authInstance.options, paths.auth, true)
  const plugins = orderedPlugins(options.plugins ?? [])
  const parsedPlugins = plugins.map((item) => ({ item, args: parsePluginArgs(item) }))
  const contributions = parsedPlugins.map(({ item, args }) => ({ item, contribution: contributionOf(item, args) }))
  const outputById = new Map(contributions.map(({ item, contribution }) => [item.id, Object.freeze({ ...contribution })]))
  const pluginEntries = Object.freeze([...outputById.entries()].map(([id, output]) => Object.freeze([id, output] as const)))
  const pluginRouters = Object.fromEntries(contributions.flatMap(({ item, contribution }) =>
    contribution.api?.router ? [[item.id, contribution.api.router]] : []))
  const applicationRouter = options.api?.router ?? {}
  const collisions = Object.keys(pluginRouters).filter((pluginId) => Object.hasOwn(applicationRouter, pluginId))
  if (collisions.length) {
    throw new Error(`Deesse plugin router namespace conflicts with application router key: ${collisions.join(", ")}`)
  }
  const schema = composeDatabaseSchema(contributions)
  options.database.initializeSchema?.(schema)
  const serverPlugins = contributions.flatMap(({ contribution }) => contribution.auth?.serverPlugins ?? [])
  const { plugins: optionPlugins, options: rawBetterAuthOptions } = authOptionPlugins(options.auth, issuer)
  const betterAuthOptions = withIssuerProtocol(rawBetterAuthOptions, issuer)
  const router = { ...applicationRouter, ...pluginRouters } as AnyRouter
  const nativeAuthPlugins = [
    ...serverPlugins,
    ...optionPlugins,
  ]
  assertUniqueAuthPluginIds(nativeAuthPlugins)
  const authOptions = {
    ...betterAuthOptions,
    basePath: paths.auth,
    database: options.database.authAdapter,
    plugins: nativeAuthPlugins as ComposedBetterAuthOptions<TAuth, TPlugins>["plugins"],
  } satisfies ComposedBetterAuthOptions<TAuth, TPlugins>
  if (options.authInstance && nativeAuthPlugins.length) {
    throw new Error("An injected Better Auth instance cannot be combined with configured auth plugins")
  }
  const auth: BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>> = options.authInstance
    ?? betterAuth<ComposedBetterAuthOptions<TAuth, TPlugins>>(authOptions)
  const getRequestContext = async (headers: Headers, request?: Request, host?: Readonly<Record<string, unknown>>) => {
    const getSession = (auth.api as { getSession: (input: { headers: Headers }) => Promise<{ session: object; user: object } | null> }).getSession
    const session = await getSession({ headers })
    return {
      database: options.database.database,
      request,
      headers,
      session: session?.session ?? null,
      user: session?.user ?? null,
      ...(host ? { host } : {}),
    }
  }
  const api = directApiClient(createRouterClient(router, {
    context: async ({ headers, request }: { headers: HeadersInit; request?: Request }) =>
      getRequestContext(new Headers(headers), request),
  })) as DeesseServerApi<ApiRouter<TApi, TPlugins>>
  const rpc = new RPCHandler(router)
  const mount = <TEnv extends Env>(host: Hono<TEnv>, mountOptions: DeesseMountOptions<TEnv> = {}): void => {
    const mountPaths = resolveDeessePaths(mountOptions.paths ?? paths)
    if (mountPaths.auth !== paths.auth) assertAuthPath(options.authInstance?.options ?? options.auth, mountPaths.auth, Boolean(options.authInstance))
    const authHandler = (context: Context<TEnv>) => auth.handler(context.req.raw)
    host.on(["GET", "POST"], mountPaths.auth, authHandler)
    host.on(["GET", "POST"], `${mountPaths.auth}/*`, authHandler)
    if (mountOptions.rpc === false) return

    if (mountOptions.rpcHandler) {
      host.all(mountPaths.rpc, mountOptions.rpcHandler)
      host.all(`${mountPaths.rpc}/*`, mountOptions.rpcHandler)
      return
    }

    const rpcHandler: Handler<TEnv> = async (context, next) => {
      const hostContext = mountOptions.context?.(context as unknown as Context<TEnv>)
      const result = await rpc.handle(context.req.raw, {
        prefix: mountPaths.rpc,
        context: await getRequestContext(context.req.raw.headers, context.req.raw, hostContext),
      })
      return result.matched ? result.response : next()
    }
    host.all(mountPaths.rpc, rpcHandler)
    host.all(`${mountPaths.rpc}/*`, rpcHandler)
  }
  const app = new Hono()
  mount(app)
  return {
    database: options.database.database as DeesseInstance<
      TDatabase,
      BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>>,
      ApiRouter<TApi, TPlugins>,
      TPlugins
    >["database"],
    auth,
    paths,
    issuer,
    api,
    plugins: Object.freeze({
      get: (id: string) => outputById.get(id),
      entries: () => pluginEntries,
    }) as PluginOutputRegistry<TPlugins>,
    handler: async (request) => app.fetch(request),
    mount,
  }
}

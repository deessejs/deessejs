import type { BetterAuthPlugin } from "better-auth"
import type { DeesseBetterAuthOptions, BetterAuthServerInstance, DatabaseAdapter, DeesseApiOptions, PluginOutput, ZodType } from "./types.js"
import type { DeessePaths } from "./paths.js"
import type { Context, Env, Handler } from "hono"

export type RuntimePlugin = {
  id: string
  args?: unknown
  definition: {
    args?: ZodType
    requires?: readonly string[]
    handler: ((args: never) => PluginOutput) | (() => PluginOutput)
  }
}

export type RuntimeOptions = {
  database: DatabaseAdapter
  auth: DeesseBetterAuthOptions
  integrationPlugins?: readonly BetterAuthPlugin[]
  authInstance?: BetterAuthServerInstance
  paths?: DeessePaths
  api?: DeesseApiOptions
  plugins?: readonly RuntimePlugin[]
}

export type DeesseHost = { readonly handler: (request: Request) => Promise<Response> }

export type DeesseMountOptions<TEnv extends Env = Env> = {
  readonly paths?: DeessePaths
  readonly context?: (context: Context<TEnv>) => Readonly<Record<string, unknown>>
  readonly rpc?: boolean
  readonly rpcHandler?: Handler<TEnv>
}

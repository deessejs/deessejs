import type { AnyPlugin, DeesseBetterAuthOptions, DatabaseAdapter, DeesseApiOptions, DeesseDatabaseAdapterContract, DeesseConfig, ExternalBetterAuth, PluginOutput, ZodType } from "./types.js"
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

export type RuntimeOptions<
  TDatabase extends DeesseDatabaseAdapterContract = DatabaseAdapter,
  TAuth extends DeesseBetterAuthOptions = DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = DeesseApiOptions,
  TPlugins extends readonly AnyPlugin[] = readonly AnyPlugin[],
> = DeesseConfig<TDatabase, TAuth, TApi, TPlugins> & {
  readonly authInstance?: ExternalBetterAuth
}

export type DeesseHost = { readonly handler: (request: Request) => Promise<Response> }

export type DeesseMountOptions<TEnv extends Env = Env> = {
  readonly paths?: DeessePaths
  readonly context?: (context: Context<TEnv>) => Readonly<Record<string, unknown>>
  readonly rpc?: boolean
  readonly rpcHandler?: Handler<TEnv>
}

import type { AnyPlugin, DeesseBetterAuthOptions, DatabaseAdapter, DeesseApiOptions, DeesseDatabaseAdapterContract, DeesseConfig } from "./types.js"
import type { DeessePaths } from "./paths.js"
import type { Context, Env, Handler } from "hono"

export type RuntimePlugin = AnyPlugin

export type RuntimeOptions<
  TDatabase extends DeesseDatabaseAdapterContract = DatabaseAdapter,
  TAuth extends DeesseBetterAuthOptions = DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = DeesseApiOptions,
  TPlugins extends readonly AnyPlugin[] = readonly AnyPlugin[],
> = DeesseConfig<TDatabase, TAuth, TApi, TPlugins>

export type DeesseHost = { readonly handler: (request: Request) => Promise<Response> }

export type DeesseMountOptions<TEnv extends Env = Env> = {
  readonly paths?: DeessePaths
  readonly context?: (context: Context<TEnv>) => Readonly<Record<string, unknown>>
  readonly rpc?: boolean
  readonly rpcHandler?: Handler<TEnv>
}

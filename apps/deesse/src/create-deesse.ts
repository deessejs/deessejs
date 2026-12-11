import type { DeesseApiOptions, DeesseConfig, DeesseBetterAuthOptions } from "./types.js"
import type { AnyPlugin, ApiRouter, BetterAuthInstance, ComposedBetterAuthOptions, DeesseDatabaseAdapterContract, DeesseInstance } from "./types.js"
import { createRuntime } from "./runtime.js"

export function createDeesseRuntime<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly []
>(
  options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>,
): DeesseInstance<
  TDatabase,
  BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>>,
  ApiRouter<TApi, TPlugins>,
  TPlugins
> {
  return createRuntime(options)
}

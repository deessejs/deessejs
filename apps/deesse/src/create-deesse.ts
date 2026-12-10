import type { AnyRouter, DeesseConfig, DeesseBetterAuthOptions } from "./types.js"
import type { AnyPlugin, ApiRouter, BetterAuthInstance, ComposedBetterAuthOptions, DeesseDatabaseAdapterContract, DeesseInstance } from "./types.js"
import { createRuntime } from "./runtime.js"
import type { RuntimeOptions } from "./runtime-types.js"

export function createDeesseRuntime<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends { router?: AnyRouter } = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly []
>(
  options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>,
): DeesseInstance<
  TDatabase,
  BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>>,
  ApiRouter<TApi, TPlugins>,
  TPlugins
> {
  return createRuntime({
    ...options,
  } as unknown as RuntimeOptions) as unknown as DeesseInstance<
    TDatabase,
    BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins>>,
    ApiRouter<TApi, TPlugins>,
    TPlugins
  >
}

import type { BetterAuthPlugin } from "better-auth"
import type { AnyRouter, DeesseConfig, DeesseBetterAuthOptions } from "./types.js"
import type { AnyPlugin, ApiRouter, BetterAuthInstance, ComposedBetterAuthOptions, DeesseDatabaseAdapterContract, DeesseInstance } from "./types.js"
import { createRuntime } from "./runtime.js"
import type { RuntimeOptions } from "./runtime-types.js"

export function createDeesseWithIntegration<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends { router?: AnyRouter } = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly [],
  const TIntegrationPlugins extends readonly BetterAuthPlugin[] = readonly [],
>(
  options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>,
  integrationPlugins: TIntegrationPlugins,
): DeesseInstance<
  TDatabase,
  BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins, TIntegrationPlugins>>,
  ApiRouter<TApi, TPlugins>,
  TPlugins
> {
  return createRuntime({
    ...options,
    integrationPlugins,
  } as unknown as RuntimeOptions) as unknown as DeesseInstance<
    TDatabase,
    BetterAuthInstance<ComposedBetterAuthOptions<TAuth, TPlugins, TIntegrationPlugins>>,
    ApiRouter<TApi, TPlugins>,
    TPlugins
  >
}

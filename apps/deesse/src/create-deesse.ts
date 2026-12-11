import type { DeesseApiOptions, DeesseBetterAuthOptions, DeesseRuntimeAuth } from "./types.js"
import type { AnyPlugin, DeesseDatabaseAdapterContract, DeesseInstance } from "./types.js"
import type { RuntimeOptions } from "./runtime-types.js"
import { createRuntime } from "./runtime.js"

export function createDeesseRuntime<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly []
>(
  options: RuntimeOptions<TDatabase, TAuth, TApi, TPlugins>,
): DeesseInstance<TDatabase, TAuth, TApi, TPlugins, DeesseRuntimeAuth<TAuth, TPlugins>> {
  return createRuntime(options)
}

import type { DeesseApiOptions, DeesseConfig, DeesseBetterAuthOptions } from "./types.js"
import type { AnyPlugin, DeesseDatabaseAdapterContract, DeesseInstance } from "./types.js"
import { createRuntime } from "./runtime.js"

export function createDeesseRuntime<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly []
>(
  options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>,
): DeesseInstance<TDatabase, TAuth, TApi, TPlugins> {
  let instance: DeesseInstance<TDatabase, TAuth, TApi, TPlugins> | undefined
  const getInstance = () => {
    if (instance === undefined) {
      // Build the runtime only when a consumer needs one of its capabilities.
      // This keeps import-time framework declarations safe in server builds.
      instance = createRuntime(options)
    }
    return instance
  }

  return new Proxy<DeesseInstance<TDatabase, TAuth, TApi, TPlugins>>(
    Object.create(Object.prototype),
    {
      get(_target, property) {
        return Reflect.get(getInstance(), property)
      },
      has(_target, property) {
        return Reflect.has(getInstance(), property)
      },
      ownKeys() {
        return Reflect.ownKeys(getInstance())
      },
      getOwnPropertyDescriptor(_target, property) {
        const descriptor = Object.getOwnPropertyDescriptor(getInstance(), property)
        return descriptor ? { ...descriptor, configurable: true } : undefined
      },
    },
  )
}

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
  const hasDeferredConfiguration = Reflect.ownKeys(options).some((property) =>
    Object.getOwnPropertyDescriptor(options, property)?.get !== undefined,
  )
  if (!hasDeferredConfiguration) return createRuntime(options)

  let instance: DeesseInstance<TDatabase, TAuth, TApi, TPlugins> | undefined
  const getInstance = () => {
    if (instance === undefined) {
      // Resolve config accessors once, at the first framework property access.
      // This keeps server-only configuration and database adapters out of build-time imports.
      instance = createRuntime({ ...options })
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

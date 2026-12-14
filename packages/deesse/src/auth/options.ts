import type { DeesseBetterAuthOptions } from "deesse"
import { createAuthConfig } from "./config.js"
import { createAuthPluginOptions } from "./plugin-options.js"

const buildAuthOptions = () => ({
  ...createAuthConfig(),
  ...createAuthPluginOptions(),
  nextCookies: true,
} satisfies DeesseBetterAuthOptions)

type AuthOptions = ReturnType<typeof buildAuthOptions>

export const createAuthOptions = (): AuthOptions => {
  let options: AuthOptions | undefined
  const getOptions = () => {
    options ??= buildAuthOptions()
    return options
  }

  return new Proxy<AuthOptions>(Object.create(Object.prototype), {
    get(_target, property) {
      return Reflect.get(getOptions(), property)
    },
    has(_target, property) {
      return Reflect.has(getOptions(), property)
    },
    ownKeys() {
      return Reflect.ownKeys(getOptions())
    },
    getOwnPropertyDescriptor(_target, property) {
      const descriptor = Object.getOwnPropertyDescriptor(getOptions(), property)
      return descriptor ? { ...descriptor, configurable: true } : undefined
    },
  })
}

import { Hono } from "hono"
import { handle } from "hono/vercel"
import { nextCookies } from "better-auth/next-js"
import type { AnyRouter, DeesseConfig, DeesseBetterAuthOptions } from "./types.js"
import type { AnyPlugin } from "./types.js"
import type { DeesseDatabaseAdapterContract } from "./types.js"
import { createDeesseWithIntegration } from "./create-deesse.js"
import type { DeesseHost } from "./runtime-types.js"

export function createDeesseNext<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends { router?: AnyRouter } = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly [],
>(options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>) {
  return createDeesseWithIntegration(options, [nextCookies()])
}

export function toNextJsHandler(instance: DeesseHost) {
  const host = new Hono()
  host.all("*", (context) => instance.handler(context.req.raw))
  return handle(host)
}

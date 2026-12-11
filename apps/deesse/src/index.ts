import type { DeesseApiOptions, DeesseBetterAuthOptions, DeesseConfig, ZodInput, ZodType } from "./types.js"
import type { AnyPlugin, DeesseConfigWithAuthInstance, DeesseDatabaseAdapterContract, DeesseInstance, DeesseRuntimeAuth, ExternalBetterAuth, PluginOutput } from "./types.js"
import { createDeesseRuntime } from "./create-deesse.js"
export { createPluginApi } from "./plugin-api.js"
import type { ConfiguredRegistration, Definition, NoArgsRegistration } from "./index.types.js"

export type { ApiRouter, BetterAuthInstance, BoundedLimit, BetterAuthServerInstance, CapabilitiesOf, ComposedBetterAuthOptions, ComposedDatabaseSchema, DatabaseAdapter, DeesseApiOptions, DeesseAuthAdapter, DeesseAuthSchema, DeesseBetterAuthOptions, DeesseConfig, DeesseConfigWithAuthInstance, ExternalBetterAuth, DeesseDatabase, DeesseDatabaseAdapter, DeesseDatabaseAdapterContract, DeesseDatabaseCapabilities, DeesseDatabaseErrorCode, DeesseDatabaseErrorFields, DeesseDatabaseFailure, DeesseDatabaseOperations, DeesseDatabaseResult, DeesseDatabaseSchema, DeesseDatabaseService, DeesseDirectApiContext, DeesseFetchHandler, DeesseFieldDefinition, DeesseFieldType, DeesseFindManyOptions, DeesseIndexDefinition, DeesseInsert, DeesseInstance, DeesseJsonValue, DeesseModelDefinition, DeesseModelResult, DeesseModelRow, DeesseNotFound, DeessePatch, DeessePluginContributionRegistry, DeesseRequestContext, DeesseRequestUser, DeesseServerApi, DeesseServerApiRouter, DeesseTransactionService, ImmutablePluginOutput, PluginContribution, PluginDefinition, PluginExtension, PluginOutput, PluginOutputEntry, PluginOutputOf, PluginOutputRegistry } from "./types.js"
export type { DeessePaths, ResolvedDeessePaths } from "./paths.js"
export type { DeesseAuthPluginOptions } from "./types.js"
export type { DeesseHost, DeesseMountOptions } from "./runtime-types.js"
export type { ConfiguredRegistration, Definition, NoArgsRegistration } from "./index.types.js"

export function plugin<const TDefinition extends { id: string; args?: never; requires?: readonly string[]; extensionPoints?: Readonly<Record<string, unknown>>; handler: () => PluginOutput }>(
  definition: TDefinition,
): (() => NoArgsRegistration<TDefinition>) & { definition: TDefinition }
export function plugin<const TId extends string, TSchema extends ZodType, TContribution extends PluginOutput,
  const TRequires extends readonly string[] = readonly [], const TPoints extends Readonly<Record<string, unknown>> = Readonly<Record<never, never>>>(
  definition: Definition<TSchema, TContribution, TRequires, TPoints> & { id: TId },
): ((args: ZodInput<TSchema>) => ConfiguredRegistration<typeof definition>) & { definition: typeof definition }
export function plugin(definition: { id: string; args?: ZodType; handler: ((args: never) => PluginOutput) | (() => PluginOutput) }) {
  const factory = (args?: unknown) => definition.args
    ? { id: definition.id, args, definition }
    : { id: definition.id, definition }
  return Object.assign(factory, { definition })
}

export function createDeesse<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly [],
>(options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins>): DeesseInstance<TDatabase, TAuth, TApi, TPlugins>
export function createDeesse<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly [],
  TAuthInstance extends ExternalBetterAuth = ExternalBetterAuth,
>(options: DeesseConfigWithAuthInstance<TDatabase, TAuth, TApi, TPlugins, TAuthInstance>): DeesseInstance<TDatabase, TAuth, TApi, TPlugins, TAuthInstance>
export function createDeesse<
  TDatabase extends DeesseDatabaseAdapterContract,
  TAuth extends DeesseBetterAuthOptions,
  TApi extends DeesseApiOptions = Record<never, never>,
  const TPlugins extends readonly AnyPlugin[] = readonly [],
>(options: DeesseConfig<TDatabase, TAuth, TApi, TPlugins> & { readonly authInstance?: ExternalBetterAuth }): DeesseInstance<TDatabase, TAuth, TApi, TPlugins, DeesseRuntimeAuth<TAuth, TPlugins>> {
  return createDeesseRuntime(options)
}

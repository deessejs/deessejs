import { organization as betterAuthOrganization, type OrganizationOptions } from "better-auth/plugins"

function serverPlugins<const TPlugins extends readonly unknown[]>(...plugins: TPlugins): TPlugins {
  return plugins
}

/**
 * Enables Better Auth's organization plugin through the Deesse plugin list.
 * The native plugin keeps its exact return type, so session, user and
 * endpoint inference match a direct `betterAuth({ plugins: [organization()] })`.
 */
export function organization<const TOptions extends OrganizationOptions = Record<never, never>>(options?: TOptions) {
  const nativePlugin = betterAuthOrganization(options)
  return {
    id: "organization" as const,
    definition: {
      id: "organization" as const,
      handler: () => ({ auth: { serverPlugins: serverPlugins(nativePlugin) } }),
    },
  }
}

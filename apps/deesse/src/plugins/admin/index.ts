import { admin as betterAuthAdmin } from "better-auth/plugins"
import type { ComponentType, ReactNode } from "react"
import { plugin, type ConfiguredRegistration } from "@/index.js"
import { z, type ZodType } from "zod"
import { AdminOverview } from "@/plugins/admin/overview.js"

export type AdminPageAccess = "allow" | "unauthenticated" | "forbidden"

export type AdminPageContext = {
  readonly user: { readonly id: string; readonly email: string; readonly [key: string]: unknown }
  readonly session: object
  readonly request: Request
  readonly params: Readonly<Record<string, string | string[]>>
}

/** Props passed to a registered page component across the Next.js RSC boundary. */
export type AdminPageComponentProps = {
  readonly params: Readonly<Record<string, string | string[]>>
}

export type AdminPageComponent =
  | ComponentType<Record<never, never>>
  | ((props: AdminPageComponentProps) => ReactNode | Promise<ReactNode>)
export type AdminOverviewDefinition = {
  readonly path: ""
  readonly title: string
  readonly component: AdminPageComponent
  readonly group?: string
  readonly order?: number
  readonly authorize?: (context: AdminPageContext) => AdminPageAccess | Promise<AdminPageAccess>
}

export type AdminPageDefinition = {
  readonly path: string
  readonly title: string
  readonly component: AdminPageComponent
  readonly group?: string
  readonly order?: number
  readonly authorize?: (context: AdminPageContext) => AdminPageAccess | Promise<AdminPageAccess>
}

export function adminPage<TPage extends AdminPageDefinition>(page: TPage): TPage {
  return page
}

type ParsedAdminOptions = {
  pages: AdminPageDefinition[]
  overview?: AdminOverviewDefinition | false | undefined
  defaultRole: string
  adminRoles: string[]
}

export type AdminOptions = {
  pages?: AdminPageDefinition[] | undefined
  overview?: AdminOverviewDefinition | false | undefined
  defaultRole?: string | undefined
  adminRoles?: string[] | undefined
}

type NativeAdminOptions = { defaultRole: string; adminRoles: string[]; ac?: undefined }
type NativeAdminPlugin = ReturnType<typeof betterAuthAdmin<NativeAdminOptions>>
function createNativeAdminPlugin({ defaultRole, adminRoles }: Pick<NativeAdminOptions, "defaultRole" | "adminRoles">): NativeAdminPlugin {
  return betterAuthAdmin<NativeAdminOptions>({ defaultRole, adminRoles })
}
type AdminHandlerOutput = {
  readonly auth: { readonly serverPlugins: readonly [NativeAdminPlugin] }
  readonly pages: readonly AdminPageDefinition[]
}

const adminOptionsSchema: ZodType<ParsedAdminOptions, AdminOptions> = z.object({
  pages: z.array(z.custom<AdminPageDefinition>()).default([]),
  overview: z.union([z.custom<AdminOverviewDefinition>(), z.literal(false)]).optional(),
  defaultRole: z.string().default("user"),
  adminRoles: z.array(z.string()).default(["admin"]),
})

function composePages(configuredPages: readonly AdminPageDefinition[], overview?: AdminOverviewDefinition | false): readonly AdminPageDefinition[] {
  const pages = [
    ...(overview === false ? [] : [overview ?? adminPage({ path: "", title: "Overview", component: AdminOverview })]),
    ...configuredPages.map((page) => ({ ...page, path: normalizeAdminPath(page.path) })),
  ]
  const paths = new Set<string>()
  for (const page of pages) {
    if (typeof page.title !== "string" || !page.title.trim() || typeof page.component !== "function") {
      throw new Error("Invalid admin page definition")
    }
    const path = normalizeAdminPath(page.path)
    const parameterNames = new Set<string>()
    for (const segment of path.split("/").filter(Boolean)) {
      if (!segment.startsWith(":")) continue
      const parameterName = segment.slice(1)
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(parameterName) || parameterNames.has(parameterName)) {
        throw new Error(`Invalid admin page parameter in path: ${page.path}`)
      }
      parameterNames.add(parameterName)
    }
    if (paths.has(path)) throw new Error(`Duplicate admin page path: ${path || "/"}`)
    paths.add(path)
  }
  return Object.freeze(pages.map((page) => Object.freeze(page as AdminPageDefinition)))
}

const handler: (args: ParsedAdminOptions) => AdminHandlerOutput = ({ pages, overview, defaultRole, adminRoles }) => {
  const contribution = {
    auth: {
      serverPlugins: [createNativeAdminPlugin({ defaultRole, adminRoles })] as const,
    },
    pages: composePages(pages, overview),
  }
  return contribution satisfies AdminHandlerOutput
}

type AdminDefinition = {
  readonly id: "admin"
  readonly args: ZodType<ParsedAdminOptions, AdminOptions>
  readonly handler: typeof handler
}

const definition: AdminDefinition = {
  id: "admin",
  args: adminOptionsSchema,
  handler,
}

export function createAdminPages(options: AdminOptions = {}): readonly AdminPageDefinition[] {
  const parsed = adminOptionsSchema.parse(options)
  return composePages(parsed.pages, parsed.overview)
}

export function normalizeAdminPath(path: string): string {
  if (typeof path !== "string" || path.includes("\\") || path.includes("?") || path.includes("#")) {
    throw new Error(`Invalid admin page path: ${path}`)
  }
  let normalized = path
  while (normalized.startsWith("/")) normalized = normalized.slice(1)
  while (normalized.endsWith("/")) normalized = normalized.slice(0, -1)
  if (normalized !== "" && normalized.split("/").some((segment) => !segment || segment === "." || segment === "..")) {
    throw new Error(`Invalid admin page path: ${path}`)
  }
  return normalized
}

export function resolveAdminPage(pages: readonly AdminPageDefinition[], path: string): AdminPageDefinition | undefined {
  return matchAdminPage(pages, path)?.page
}

export function matchAdminPage(pages: readonly AdminPageDefinition[], path: string): { page: AdminPageDefinition; params: Readonly<Record<string, string>> } | undefined {
  const normalizedPath = normalizeAdminPath(path)
  const actualSegments = normalizedPath ? normalizedPath.split("/") : []
  for (const page of pages) {
    const patternSegments = normalizeAdminPath(page.path) ? normalizeAdminPath(page.path).split("/") : []
    if (patternSegments.length !== actualSegments.length) continue
    const params = matchSegments(patternSegments, actualSegments)
    if (params) return { page, params }
  }
  return undefined
}

function matchSegments(
  patternSegments: readonly string[],
  actualSegments: readonly string[],
): Readonly<Record<string, string>> | undefined {
  const params: Record<string, string> = {}
  for (let index = 0; index < patternSegments.length; index += 1) {
    const pattern = patternSegments[index]
    const value = actualSegments[index]
    if (pattern?.startsWith(":")) {
      if (!value) return undefined
      params[pattern.slice(1)] = value
    } else if (pattern !== value) {
      return undefined
    }
  }
  return params
}

const createAdminPlugin = plugin(definition)

export type AdminPluginOutput = ReturnType<typeof definition.handler>

export type AdminPluginRegistration = ConfiguredRegistration<typeof definition>

export type AdminPluginFactory = ((options?: AdminOptions) => AdminPluginRegistration) & { readonly definition: typeof definition }

export const admin: AdminPluginFactory = Object.assign((options: AdminOptions = {}) => {
  return createAdminPlugin(options)
}, { definition })

import { headers } from "next/headers.js"
import { notFound, redirect } from "next/navigation.js"
import type { ReactNode } from "react"
import { admin, matchAdminPage, normalizeAdminPath, type AdminPageComponent, type AdminPageContext, type AdminPageDefinition, type AdminPluginOutput } from "@/plugins/admin/index.js"
import { resolveAdminAccess } from "@/plugins/admin/access.js"
import { AccessDenied, AdminDashboard } from "@/plugins/admin/views.js"

export type AdminSession = {
  session: object
  user: { id: string; email: string; role?: unknown; name?: string }
}

type AdminRuntime = {
  auth: {
    api: {
      getSession: (input: { headers: Headers }) => Promise<AdminSession | null>
    }
  }
  plugins: { get(id: typeof admin.definition.id): AdminPluginOutput | undefined }
}

export type AdminPageProps = {
  runtime?: AdminRuntime
  pages?: readonly AdminPageDefinition[]
  getSession?: (headers: Headers) => Promise<AdminSession | null>
  isAdmin?: (user: AdminSession["user"]) => boolean
  renderLayout?: (input: { children: ReactNode; path: string; title: string; pages: readonly AdminPageDefinition[]; user: AdminSession["user"]; session: AdminSession["session"] }) => ReactNode
  path?: string
  signInPath?: string
  forbidden?: "page" | "not-found"
}

export async function AdminPage({
  runtime,
  pages: suppliedPages,
  getSession,
  isAdmin,
  renderLayout,
  path = "/",
  signInPath = "/",
  forbidden = "page",
}: AdminPageProps): Promise<ReactNode> {
  const pages = getRegisteredPages(suppliedPages, runtime)
  const requestHeaders = await headers()
  const session = await resolveSession(runtime, getSession, requestHeaders)
  return renderAdminPage({
    pages,
    session,
    isAdmin,
    renderLayout,
    requestHeaders,
    path,
    signInPath,
    forbidden,
  })
}

function getRegisteredPages(
  suppliedPages: readonly AdminPageDefinition[] | undefined,
  runtime: AdminRuntime | undefined,
): readonly AdminPageDefinition[] {
  const runtimeOutput = runtime?.plugins.get(admin.definition.id) as AdminPluginOutput | undefined
  const pages = suppliedPages ?? runtimeOutput?.pages
  if (!Array.isArray(pages)) {
    throw new Error(`AdminPage requires registered ${admin.definition.id} pages.`)
  }
  return pages
}

async function resolveSession(
  runtime: AdminRuntime | undefined,
  getSession: AdminPageProps["getSession"],
  requestHeaders: Headers,
): Promise<AdminSession | null> {
  if (getSession) return getSession(requestHeaders)
  if (runtime) return runtime.auth.api.getSession({ headers: requestHeaders })
  return null
}

async function renderAdminPage(input: {
  pages: readonly AdminPageDefinition[]
  session: AdminSession | null
  isAdmin: AdminPageProps["isAdmin"]
  renderLayout: AdminPageProps["renderLayout"]
  requestHeaders: Headers
  path: string
  signInPath: string
  forbidden: "page" | "not-found"
}): Promise<ReactNode> {
  const access = resolvePageAccess(input.session, input.isAdmin)
  if (access === "unauthenticated") redirect(input.signInPath)
  if (access !== "allowed" || !input.session) return renderDenied(input.forbidden)

  const currentPath = normalizeAdminPath(input.path)
  const match = matchAdminPage(input.pages, currentPath)
  if (!match) notFound()

  return renderMatchedPage({ ...input, currentPath, match, session: input.session })
}

async function renderMatchedPage(input: {
  pages: readonly AdminPageDefinition[]
  session: AdminSession
  renderLayout: AdminPageProps["renderLayout"]
  requestHeaders: Headers
  currentPath: string
  signInPath: string
  match: NonNullable<ReturnType<typeof matchAdminPage>>
}): Promise<ReactNode> {
  const { page, params } = input.match
  const pageRequest = createPageRequest(input.requestHeaders, input.currentPath)
  const context: AdminPageContext = {
    user: input.session.user,
    session: input.session.session,
    request: pageRequest,
    params,
  }
  const access = await resolveRegisteredPageAccess(page, context)
  if (access === "unauthenticated") redirect(input.signInPath)
  if (access === "forbidden") return <AccessDenied />

  const PageComponent = page.component as AdminPageComponent
  const content = <PageComponent params={params} />
  if (input.renderLayout) {
    return input.renderLayout({
      children: content,
      path: input.currentPath,
      title: page.title,
      pages: input.pages,
      user: input.session.user,
      session: input.session.session,
    })
  }
  return <AdminDashboard
    name={input.session.user.name ?? "Administrator"}
    path={input.currentPath}
    pages={input.pages}
    title={page.title}
    content={content}
  />
}

async function resolveRegisteredPageAccess(
  page: AdminPageDefinition,
  context: AdminPageContext,
): Promise<"allowed" | "unauthenticated" | "forbidden"> {
  if (!page.authorize) return "allowed"
  const access = await page.authorize(context)
  return access === "allow" ? "allowed" : access
}

function createPageRequest(requestHeaders: Headers, currentPath: string): Request {
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost"
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http"
  return new Request(`${protocol}://${host}/admin/${currentPath}`, { headers: requestHeaders })
}

function renderDenied(forbidden: AdminPageProps["forbidden"]): ReactNode {
  if (forbidden === "not-found") notFound()
  return <AccessDenied />
}

function resolvePageAccess(
  session: AdminSession | null,
  isAdmin: AdminPageProps["isAdmin"],
): "allowed" | "unauthenticated" | "forbidden" {
  if (!session) return "unauthenticated"
  if (isAdmin) return isAdmin(session.user) ? "allowed" : "forbidden"
  return resolveAdminAccess(session.user)
}

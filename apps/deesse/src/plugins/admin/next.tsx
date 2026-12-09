import Link from "next/link"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import type { ReactNode } from "react"
import { admin, matchAdminPage, normalizeAdminPath, type AdminPageComponent, type AdminPageContext, type AdminPageDefinition, type AdminPluginOutput } from "./index.js"
import { resolveAdminAccess } from "./access.js"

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

function AdminDashboard({
  name,
  path,
  pages,
  title,
  content,
}: {
  name: string
  path: string
  pages: AdminPluginOutput["pages"]
  title: string
  content: ReactNode
}) {
  const orderedPages = pages.filter((page) => !page.path.split("/").some((segment) => segment.startsWith(":"))).toSorted((left, right) => (left.order ?? 0) - (right.order ?? 0))

  return (
    <main className="flex min-h-screen bg-background text-foreground">
      <aside className="flex w-60 shrink-0 flex-col gap-8 border-r border-border bg-card p-5" aria-label="Admin navigation">
        <Link className="text-sm font-semibold tracking-tight text-card-foreground" href="/admin">
          DeesseJS Admin
        </Link>
        <nav className="grid gap-1">
          {orderedPages.map((page) => {
            const href = page.path ? `/admin/${page.path}` : "/admin"
            const active = page.path === path
            return (
              <Link
                key={page.path}
                className={`rounded-md px-3 py-2 text-sm ${active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                aria-current={active ? "page" : undefined}
                href={href}
              >
                {page.title}
              </Link>
            )
          })}
        </nav>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col gap-8 p-6 md:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="grid gap-1">
            <span className="w-fit rounded-full border px-2 py-0.5 text-xs">Dashboard</span>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          </div>
          <span className="text-sm text-muted-foreground">Signed in as {name}</span>
        </header>
        {content}
      </section>
    </main>
  )
}

function AccessDenied() {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6 text-foreground">
      <section className="w-full max-w-lg rounded-lg border bg-card p-6 text-card-foreground">
        <header className="grid gap-2">
          <span className="w-fit rounded-full border px-2 py-0.5 text-xs">403</span>
          <h1 className="text-2xl font-semibold">Admin access required</h1>
          <p className="text-sm text-muted-foreground">Your account is signed in but does not have the admin role.</p>
        </header>
        <div className="mt-4">
          <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/">
            Return to the application
          </Link>
        </div>
      </section>
    </main>
  )
}

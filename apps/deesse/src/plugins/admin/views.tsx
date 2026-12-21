import Link from "next/link.js"
import type { ReactNode } from "react"
import type { AdminPluginOutput } from "@/plugins/admin/index.js"

export function AdminDashboard({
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
  const orderedPages = pages
    .filter((page) => !page.path.split("/").some((segment) => segment.startsWith(":")))
    .toSorted((left, right) => (left.order ?? 0) - (right.order ?? 0))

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

export function AccessDenied() {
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

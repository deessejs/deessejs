import type { ReactNode } from "react"

/**
 * Chrome for the workspace pages.
 *
 * The pathless route group has no organization params. Organization
 * workspace chrome is rendered by the child layout that owns the slug.
 */
export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode
}) {
  return <>{children}</>
}

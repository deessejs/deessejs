"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"

import { projectContextKey } from "@/lib/dashboard-context-keys"

export type ProjectContextData = {
  organizationId: string
  organizationSlug: string
  projectId: string
  name: string
}

export type ProjectContextValue = ProjectContextData & {
  refresh: () => void
  update: (name: string) => void
}

export const ProjectContext = createContext<ProjectContextValue | null>(null)

export function ProjectProvider({
  project,
  children,
}: {
  project: ProjectContextData
  children: ReactNode
}) {
  const router = useRouter()
  const scopeKey = projectContextKey(project)
  const [nameOverride, setNameOverride] = useState<{
    scopeKey: string
    name: string
  } | null>(null)
  const name =
    nameOverride?.scopeKey === scopeKey ? nameOverride.name : project.name
  const refresh = useCallback(() => router.refresh(), [router])
  const update = useCallback(
    (nextName: string) => {
      setNameOverride({ scopeKey, name: nextName })
    },
    [scopeKey],
  )
  const { organizationId, organizationSlug, projectId } = project
  const value = useMemo(
    () => ({
      organizationId,
      organizationSlug,
      projectId,
      name,
      refresh,
      update,
    }),
    [organizationId, organizationSlug, projectId, name, refresh, update],
  )

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  )
}

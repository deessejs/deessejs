"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"

export type ProjectContextData = {
  organizationId: string
  organizationSlug: string
  projectId: string
  name: string
}

export type ProjectContextValue = ProjectContextData & {
  refresh: () => void
  update: (patch: Partial<Pick<ProjectContextData, "name">>) => void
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
  const [current, setCurrent] = useState(project)
  const refresh = useCallback(() => router.refresh(), [router])
  const update = useCallback(
    (patch: Partial<Pick<ProjectContextData, "name">>) => {
      setCurrent((previous) => ({ ...previous, ...patch }))
    },
    [],
  )
  const value = useMemo(
    () => ({ ...current, refresh, update }),
    [current, refresh, update],
  )

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  )
}

"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"

export type OrganizationContextData = {
  id: string
  slug: string
  name: string
  role: string
}

export type OrganizationContextValue = OrganizationContextData & {
  refresh: () => void
  update: (patch: Partial<Pick<OrganizationContextData, "name">>) => void
}

export const OrganizationContext =
  createContext<OrganizationContextValue | null>(null)

export function OrganizationProvider({
  organization,
  children,
}: {
  organization: OrganizationContextData
  children: ReactNode
}) {
  const router = useRouter()
  const [current, setCurrent] = useState(organization)
  const refresh = useCallback(() => router.refresh(), [router])
  const update = useCallback(
    (patch: Partial<Pick<OrganizationContextData, "name">>) => {
      setCurrent((previous) => ({ ...previous, ...patch }))
    },
    [],
  )
  const value = useMemo(
    () => ({ ...current, refresh, update }),
    [current, refresh, update],
  )

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

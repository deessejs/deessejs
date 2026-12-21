"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"

import { organizationContextKey } from "@/lib/dashboard-context-keys"

export type OrganizationContextData = {
  id: string
  slug: string
  name: string
  role: string
}

export type OrganizationContextValue = OrganizationContextData & {
  refresh: () => void
  update: (name: string) => void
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
  const scopeKey = organizationContextKey(organization)
  const [nameOverride, setNameOverride] = useState<{
    scopeKey: string
    name: string
  } | null>(null)
  const name =
    nameOverride?.scopeKey === scopeKey ? nameOverride.name : organization.name
  const refresh = useCallback(() => router.refresh(), [router])
  const update = useCallback(
    (nextName: string) => {
      setNameOverride({ scopeKey, name: nextName })
    },
    [scopeKey],
  )
  const { id, slug, role } = organization
  const value = useMemo(
    () => ({ id, slug, name, role, refresh, update }),
    [id, slug, name, role, refresh, update],
  )

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

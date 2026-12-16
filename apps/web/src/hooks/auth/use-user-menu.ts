"use client"

import { useState } from "react"
import { useAuthClient } from "@/hooks/auth/auth-client-provider"
import { resolveAppPath } from "@/components/headers/user-menu-helpers"

export function useUserMenu(baseUrl: string) {
  const authClient = useAuthClient()
  const { data: session, isPending } = authClient.useSession()
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function signOut() {
    setLoggingOut(true)
    setLogoutDialogOpen(false)
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          // window.location.href (full reload) instead of
          // router.push: the React signal must be cleared
          // and the next paint must show the anonymous
          // CTA set.
          window.location.href = resolveAppPath("/login", baseUrl)
        },
      },
    })
  }

  return {
    session,
    isPending,
    logoutDialogOpen,
    setLogoutDialogOpen,
    loggingOut,
    handleLogout: () => void signOut(),
  }
}

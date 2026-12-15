"use client"

import { useUserMenu } from "@/hooks/auth/use-user-menu"
import { UserMenu } from "@/components/headers/user-menu.tsx"

export function UserMenuClient({
  variant,
  baseUrl,
}: {
  variant: "desktop" | "mobile"
  baseUrl: string
}) {
  const view = useUserMenu(baseUrl)
  return <UserMenu variant={variant} baseUrl={baseUrl} view={view} />
}

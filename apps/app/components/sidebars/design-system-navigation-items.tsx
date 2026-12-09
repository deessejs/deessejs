"use client"

import Link from "next/link"
import { BlocksIcon, PaintbrushIcon } from "lucide-react"
import { SidebarMenuButton, SidebarMenuItem } from "@workspace/ui/components/sidebar"

const BASE_HREF = "/admin/design-system"
const COMPONENTS_HREF = `${BASE_HREF}/components`
const SECTIONS_HREF = `${BASE_HREF}/sections`

export function DesignSystemNavigationItems({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname.startsWith(BASE_HREF)} tooltip="Components and Sections">
          <Link href={COMPONENTS_HREF} aria-current={pathname.startsWith(BASE_HREF) ? "page" : undefined} onClick={onNavigate}>
            <PaintbrushIcon className="size-4" aria-hidden />
            <span>Components and Sections</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname.startsWith(COMPONENTS_HREF)} tooltip="Components">
          <Link href={COMPONENTS_HREF} aria-current={pathname.startsWith(COMPONENTS_HREF) ? "page" : undefined} onClick={onNavigate}>
            <PaintbrushIcon className="size-4" aria-hidden />
            <span>Components</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname.startsWith(SECTIONS_HREF)} tooltip="Sections">
          <Link href={SECTIONS_HREF} aria-current={pathname.startsWith(SECTIONS_HREF) ? "page" : undefined} onClick={onNavigate}>
            <BlocksIcon className="size-4" aria-hidden />
            <span>Sections</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </>
  )
}

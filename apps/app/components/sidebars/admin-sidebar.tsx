"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import {
  BlocksIcon,
  ClipboardCheckIcon,
  InboxIcon,
  LayoutTemplateIcon,
  MailIcon,
  PaintbrushIcon,
} from "lucide-react"

import { NavUser } from "@/components/sidebars/nav-user"

const TEMPLATES_HREF = "/admin/templates"
const SUBMISSIONS_HREF = "/admin/templates/submissions"
const BLOCKS_HREF = "/admin/blocks"
const BLOCK_SUBMISSIONS_HREF = "/admin/blocks/submissions"
const PROJECT_INQUIRIES_HREF = "/admin/project-inquiries"
const PLAYBOOK_SIGNUPS_HREF = "/admin/playbook"
const DESIGN_SYSTEM_HREF = "/admin/design-system"
const DESIGN_SYSTEM_COMPONENTS_HREF = `${DESIGN_SYSTEM_HREF}/components`
const DESIGN_SYSTEM_SECTIONS_HREF = `${DESIGN_SYSTEM_HREF}/sections`

export function AdminSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const isTemplatesActive =
    pathname === TEMPLATES_HREF ||
    (pathname.startsWith(`${TEMPLATES_HREF}/`) &&
      !pathname.startsWith(SUBMISSIONS_HREF))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b bg-background px-4">
        <span className="text-sm font-semibold">Administration</span>
      </SidebarHeader>
      <SidebarContent className="bg-background">
        <SidebarGroup>
          <SidebarGroupLabel>Catalog</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(DESIGN_SYSTEM_HREF)}
                tooltip="Components and Sections"
              >
                <Link
                  href={DESIGN_SYSTEM_COMPONENTS_HREF}
                  aria-current={
                    pathname.startsWith(DESIGN_SYSTEM_HREF) ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <PaintbrushIcon className="size-4" aria-hidden />
                  <span>Components and Sections</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname.startsWith(DESIGN_SYSTEM_COMPONENTS_HREF)} tooltip="Components">
                <Link href={DESIGN_SYSTEM_COMPONENTS_HREF} aria-current={pathname.startsWith(DESIGN_SYSTEM_COMPONENTS_HREF) ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                  <PaintbrushIcon className="size-4" aria-hidden />
                  <span>Components</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname.startsWith(DESIGN_SYSTEM_SECTIONS_HREF)} tooltip="Sections">
                <Link href={DESIGN_SYSTEM_SECTIONS_HREF} aria-current={pathname.startsWith(DESIGN_SYSTEM_SECTIONS_HREF) ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                  <BlocksIcon className="size-4" aria-hidden />
                  <span>Sections</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={isTemplatesActive}
                tooltip="Templates"
              >
                <Link
                  href={TEMPLATES_HREF}
                  aria-current={isTemplatesActive ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                >
                  <LayoutTemplateIcon className="size-4" aria-hidden />
                  <span>Templates</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === BLOCKS_HREF}
                tooltip="Blocks"
              >
                <Link
                  href={BLOCKS_HREF}
                  aria-current={pathname === BLOCKS_HREF ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                >
                  <BlocksIcon className="size-4" aria-hidden />
                  <span>Blocks</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === BLOCK_SUBMISSIONS_HREF}
                tooltip="Block submissions"
              >
                <Link
                  href={BLOCK_SUBMISSIONS_HREF}
                  aria-current={
                    pathname === BLOCK_SUBMISSIONS_HREF ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <ClipboardCheckIcon className="size-4" aria-hidden />
                  <span>Block submissions</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === SUBMISSIONS_HREF}
                tooltip="Publication requests"
              >
                <Link
                  href={SUBMISSIONS_HREF}
                  aria-current={
                    pathname === SUBMISSIONS_HREF ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <ClipboardCheckIcon className="size-4" aria-hidden />
                  <span>Publication requests</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Intake</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === PROJECT_INQUIRIES_HREF}
                tooltip="Project inquiries"
              >
                <Link
                  href={PROJECT_INQUIRIES_HREF}
                  aria-current={
                    pathname === PROJECT_INQUIRIES_HREF ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <InboxIcon className="size-4" aria-hidden />
                  <span>Project inquiries</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === PLAYBOOK_SIGNUPS_HREF}
                tooltip="Playbook signups"
              >
                <Link
                  href={PLAYBOOK_SIGNUPS_HREF}
                  aria-current={
                    pathname === PLAYBOOK_SIGNUPS_HREF ? "page" : undefined
                  }
                  onClick={() => setOpenMobile(false)}
                >
                  <MailIcon className="size-4" aria-hidden />
                  <span>Playbook signups</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t bg-background">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

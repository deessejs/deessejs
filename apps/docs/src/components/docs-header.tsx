"use client"

import type { ComponentProps } from "react"
import Link from "next/link"
import { PanelLeft } from "lucide-react"
import { useDocsLayout } from "fumadocs-ui/layouts/docs"
import { buttonVariants } from "@workspace/ui/components/button"
import { SiteHeader, SiteLogo } from "@workspace/ui/components/site-header"

export function DocsHeader(props: ComponentProps<"header">) {
  const { slots } = useDocsLayout()
  const SidebarTrigger = slots.sidebar.trigger

  return (
    <SiteHeader
      brandSlot={
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold"
          aria-label="DeesseJS home"
        >
          <SiteLogo />
          <span className="hidden sm:inline">DeesseJS</span>
        </Link>
      }
      mobileBrandSlot={
        <Link href="/" className="text-lg font-semibold">
          DeesseJS
        </Link>
      }
      className={`w-full [grid-area:header] ${props.className ?? ""}`}
      mobileActionSlot={
        <SidebarTrigger
          aria-label="Open documentation sidebar"
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <PanelLeft aria-hidden="true" />
        </SidebarTrigger>
      }
      leftSlot={
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-5 text-sm"
        >
          <Link
            className="text-muted-foreground hover:text-foreground"
            href="/"
          >
            Home
          </Link>
          <Link
            className="text-muted-foreground hover:text-foreground"
            href="/templates"
          >
            Templates
          </Link>
          <Link className="font-medium text-foreground" href="/docs">
            Docs
          </Link>
        </nav>
      }
      mobileMenuSlot={
        <nav
          aria-label="Main navigation"
          className="flex flex-col gap-4 text-base"
        >
          <Link href="/">Home</Link>
          <Link href="/templates">Templates</Link>
          <Link href="/docs">Docs</Link>
        </nav>
      }
    />
  )
}

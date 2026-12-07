import type { ComponentProps } from "react"
import Link from "next/link"
import { source } from "@/lib/source"
import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { baseOptions } from "@/lib/layout.shared"
import { SiteHeader, SiteLogo } from "@workspace/ui/components/site-header"

function DocsHeader(props: ComponentProps<"header">) {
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

export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions()}
      containerProps={{ className: "[--fd-header-height:--spacing(14)]" }}
      slots={{ header: DocsHeader }}
    >
      {children}
    </DocsLayout>
  )
}

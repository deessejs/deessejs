import { source } from "@/lib/source"
import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { baseOptions } from "@/lib/layout.shared"
import { DocsHeader } from "@/components/docs-header"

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

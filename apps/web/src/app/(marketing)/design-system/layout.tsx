import type { ReactNode } from "react"

import { ReferenceNavigation } from "@/components/design-system/reference-navigation"

export default function DesignSystemLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-12">
      <ReferenceNavigation />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

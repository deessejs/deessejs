import type { ReactNode } from "react"

import { ReferenceNavigation } from "@/components/design-system/reference-navigation"

export default function DesignSystemLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="mx-auto grid max-w-6xl min-w-0 grid-cols-1 gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 lg:px-10 lg:py-12">
      <ReferenceNavigation />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

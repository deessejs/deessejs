"use client"

import { useRef } from "react"
import Link from "next/link"
import { LazyMotion, domAnimation, m, useDragControls } from "motion/react"
import { ShieldCheckIcon } from "lucide-react"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

export function AdminBubble() {
  const { data: session } = client.auth.useSession()
  const bounds = useRef<HTMLDivElement>(null)
  const dragControls = useDragControls()

  if (session?.user.role !== "admin") return null

  return (
    <LazyMotion features={domAnimation}>
      <div ref={bounds} className="pointer-events-none fixed inset-0 z-50">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <m.div
              drag
              dragListener={false}
              dragControls={dragControls}
              dragConstraints={bounds}
              dragMomentum={false}
              className="pointer-events-auto fixed right-6 bottom-6 touch-none"
            >
              <Button
                type="button"
                size="icon"
                variant="default"
                aria-label="Open admin menu"
                title="Admin"
                onPointerDown={(event) => {
                  if (event.button === 0) dragControls.start(event)
                }}
                className="size-12 rounded-full shadow-lg"
              >
                <ShieldCheckIcon aria-hidden="true" className="size-5" />
              </Button>
            </m.div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <DropdownMenuItem asChild>
              <Link href="/admin/home">Admin dashboard</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/feature-flags">Feature flags</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </LazyMotion>
  )
}

import type { ReactNode } from "react"
import { Menu } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@workspace/ui/components/sheet"

/** Shared site header shell. Applications provide their own navigation and actions. */
export function SiteHeader({
  brandSlot,
  mobileBrandSlot,
  leftSlot,
  rightSlot,
  mobileMenuSlot,
  mobileActionSlot,
  className,
}: {
  brandSlot: ReactNode
  mobileBrandSlot: ReactNode
  leftSlot?: ReactNode
  rightSlot?: ReactNode
  mobileMenuSlot?: ReactNode
  mobileActionSlot?: ReactNode
  className?: string
}) {
  return (
    <header
      className={`sticky top-0 z-40 border-b bg-background ${className ?? ""}`}
    >
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-4">
          {brandSlot}
          <div className="hidden sm:flex">{leftSlot}</div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">{rightSlot}</div>
          {mobileActionSlot ? (
            <div className="flex items-center gap-2 md:hidden">
              {mobileActionSlot}
            </div>
          ) : null}
          <div className="flex items-center gap-2 sm:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                >
                  <Menu className="size-4" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex flex-col gap-6 bg-background p-6"
                style={{ width: "100vw", maxWidth: "100vw" }}
              >
                {mobileBrandSlot}
                <div className="flex flex-col gap-2">{mobileMenuSlot}</div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}

export function SiteLogo() {
  return (
    <svg
      width="20"
      height="17.5"
      viewBox="0 0 109 95"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="text-foreground"
    >
      <path
        d="M36.377 61.0078L16.877 94.5078H0.876953L28.377 48.0078L36.377 61.0078Z"
        fill="currentColor"
      />
      <path
        d="M43.877 94.0078H27.877L46.877 62.0078V61.0078L33.877 38.5078L41.377 25.0078L62.877 61.5078L43.877 94.0078Z"
        fill="currentColor"
      />
      <path
        d="M107.877 94.0078H54.877L62.877 80.0078H99.877L107.877 94.0078Z"
        fill="currentColor"
      />
      <path
        d="M94.877 71.0078H78.877L46.877 15.0078L54.877 1.00781L94.877 71.0078Z"
        fill="currentColor"
      />
      <path
        d="M36.377 61.0078L16.877 94.5078H0.876953L28.377 48.0078L36.377 61.0078Z"
        stroke="currentColor"
      />
      <path
        d="M43.877 94.0078H27.877L46.877 62.0078V61.0078L33.877 38.5078L41.377 25.0078L62.877 61.5078L43.877 94.0078Z"
        stroke="currentColor"
      />
      <path
        d="M107.877 94.0078H54.877L62.877 80.0078H99.877L107.877 94.0078Z"
        stroke="currentColor"
      />
      <path
        d="M94.877 71.0078H78.877L46.877 15.0078L54.877 1.00781L94.877 71.0078Z"
        stroke="currentColor"
      />
    </svg>
  )
}

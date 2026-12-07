"use client"

import { useContext } from "react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { BoxesIcon } from "lucide-react"
import { OrganizationsContext } from "./organizations-interactions"

export function OrganizationsCards() {
  const context = useContext(OrganizationsContext)
  if (!context) throw new Error("OrganizationsCards requires its provider")
  const { filtered, choose } = context
  if (filtered.length === 0) return null

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {filtered.map((organization) => (
        <Button
          key={organization.id}
          variant="ghost"
          onClick={async () => {
            await choose(organization.id, organization.slug)
          }}
          className="h-auto min-h-[70px] w-full justify-start gap-3 rounded-lg border border-border bg-background p-3 text-foreground transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted">
            <BoxesIcon className="size-[18px]" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start">
            <span className="flex w-full min-w-0 items-center gap-2">
              <span className="truncate text-sm font-medium">
                {organization.name}
              </span>
              <Badge
                variant="secondary"
                className="ml-auto h-5 px-2 text-[10px]"
              >
                {organization.plan === "pro" ? "Pro" : "Free"}
              </Badge>
            </span>
            <span className="truncate text-xs font-normal text-muted-foreground">
              /{organization.slug}
            </span>
          </span>
        </Button>
      ))}
    </div>
  )
}

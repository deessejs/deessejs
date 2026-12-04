"use client"

import { useDebouncedValue } from "@/hooks/catalog/use-debounced-value"
import { Bell, Check, CircleAlert, Plus, Search, X } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"
import { ButtonPreviewDemo } from "./button-preview-demo.js"
import type { CatalogueComponent } from "./catalogue.js"
import { SearchPreview, OtpPreview, TagsPreview } from "./preview-interaction-demos.js"

export function renderPreview(slug: CatalogueComponent["slug"]) {
  switch (slug) {
    case "button":
      return (
        <div className="flex flex-wrap items-center gap-3">
          <Button>Place order</Button>
          <Button variant="ghost">Save for later</Button>
          <Button variant="destructive">Cancel</Button>
        </div>
      )
    case "button-group":
      return (
        <div className="flex divide-x divide-border rounded-md border border-border">
          <Button variant="outline" className="rounded-none border-0">
            Day
          </Button>
          <Button variant="outline" className="rounded-none border-0">
            Week
          </Button>
          <Button variant="outline" className="rounded-none border-0">
            Month
          </Button>
        </div>
      )
    case "split-button":
      return (
        <div className="flex">
          <Button variant="default">Save</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="default" size="icon" aria-label="More options">
                <Plus className="size-4 rotate-45" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Save as draft</DropdownMenuItem>
              <DropdownMenuItem>Save as copy</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )
    case "icon-button":
      return (
        <div className="flex gap-2">
          <Button size="icon" variant="outline" aria-label="Add item">
            <Plus className="size-4" aria-hidden />
          </Button>
          <Button size="icon" variant="default" aria-label="Notifications">
            <Bell className="size-4" aria-hidden />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Dismiss">
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      )
    case "loading-button":
      return <ButtonPreviewDemo />

    case "input":
      return (
        <div className="flex w-full max-w-xs flex-col gap-2">
          <Input type="email" placeholder="Email" autoComplete="email" />
          <Input
            type="password"
            placeholder="Password"
            autoComplete="current-password"
          />
        </div>
      )
    case "input-search":
      return <SearchPreview />
    case "input-otp":
      return <OtpPreview />
    case "input-tags":
      return <TagsPreview />
    case "textarea":
      return (
        <Textarea
          placeholder="Tell us what's on your mind…"
          className="min-h-24 max-w-md"
        />
      )

    // ── badge ────────────────────────────────────────────────
    case "badge":
      // Real use case: a list of bug-fix / version tags pinned to
      // an issue card. Each variant maps to a real state a
      // project tracker would show.
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">Fixed</Badge>
          <Badge variant="warning">In review</Badge>
          <Badge variant="destructive">Blocked</Badge>
          <Badge variant="secondary">v2.1.0</Badge>
          <Badge>Open</Badge>
        </div>
      )
    case "badge-dot":
      return (
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">
            <span
              className="size-1.5 rounded-full bg-emerald-500"
              aria-hidden
            />
            Online
          </Badge>
          <Badge variant="destructive">
            <span className="size-1.5 rounded-full bg-red-500" aria-hidden />
            Offline
          </Badge>
          <Badge variant="warning">
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
            Syncing
          </Badge>
        </div>
      )
    case "badge-removable":
      return (
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            urgent
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove urgent"
              className="ml-1"
            >
              <X className="size-3" aria-hidden />
            </Button>
          </Badge>
          <Badge variant="success">
            <Check className="size-3" aria-hidden />
            shipped
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove shipped"
              className="ml-1"
            >
              <X className="size-3" aria-hidden />
            </Button>
          </Badge>
        </div>
      )
    case "badge-icon":
      return (
        <div className="flex flex-wrap gap-2">
          <Badge>
            <Bell className="size-3" aria-hidden />
            Notifications
          </Badge>
          <Badge variant="destructive">
            <CircleAlert className="size-3" aria-hidden />
            Alerts
          </Badge>
        </div>
      )
    case "badge-numeric":
      return (
        <div className="flex flex-wrap gap-2">
          <Badge>3</Badge>
          <Badge>42</Badge>
          <Badge>99</Badge>
          <Badge variant="destructive">99+</Badge>
        </div>
      )
    default:
      return (
        <div className="flex flex-col items-center justify-center gap-2 text-center">
          <span className="font-mono text-copy-13 text-muted-foreground">
            {slug}
          </span>
          <span className="text-copy-13 text-muted-foreground">
            Preview coming in V3.
          </span>
        </div>
      )
  }
}

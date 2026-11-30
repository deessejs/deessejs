"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { BlocksIcon, FilePlus2Icon, FolderPlusIcon, PlusIcon } from "lucide-react"

export function WorkspaceCreateMenu({
  organizationSlug,
  canManage,
}: {
  organizationSlug: string
  canManage: boolean
}) {
  if (!canManage) return null
  const base = `/${organizationSlug}`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5">
          <PlusIcon aria-hidden="true" className="size-4" />
          <span>Create New</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Create in this organization</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`${base}/projects/import`}>
            <FolderPlusIcon aria-hidden="true" />
            <span>Import project from GitHub</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`${base}/templates?create=1`}>
            <FilePlus2Icon aria-hidden="true" />
            <span>Create private template</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`${base}/blocks?create=1`}>
            <BlocksIcon aria-hidden="true" />
            <span>Add private block</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

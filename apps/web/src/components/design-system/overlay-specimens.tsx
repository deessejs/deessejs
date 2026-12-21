"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { toast } from "sonner"
import { SpecimenPanel } from "@/components/design-system/common"

export function DialogSpecimen() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Edit profile</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Update the name shown to your team.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="dialog-name">Display name</Label>
          <Input id="dialog-name" defaultValue="Ada Morgan" />
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
export function DropdownSpecimen() {
  const [checked, setChecked] = useState(true)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Project actions</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Project</DropdownMenuLabel>
        <DropdownMenuItem>Open settings</DropdownMenuItem>
        <DropdownMenuItem>Invite member</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={checked}
          onCheckedChange={setChecked}
        >
          Show activity
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem disabled>Archive unavailable</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export function PopoverSpecimen() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Project details</Button>
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverHeader>
          <PopoverTitle>Project details</PopoverTitle>
          <PopoverDescription>
            Short, contextual information.
          </PopoverDescription>
        </PopoverHeader>
        <p className="text-sm text-muted-foreground">Updated 4 minutes ago</p>
      </PopoverContent>
    </Popover>
  )
}
export function SheetSpecimen() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Open details</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Project details</SheetTitle>
          <SheetDescription>
            A side panel keeps the current page in context.
          </SheetDescription>
        </SheetHeader>
        <div className="p-4 text-sm text-muted-foreground">
          Owner: Ada Morgan
        </div>
      </SheetContent>
    </Sheet>
  )
}
export function CommandSpecimen() {
  return (
    <Command className="max-w-lg rounded-lg border border-border">
      <CommandInput placeholder="Search pages and actions" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigate">
          <CommandItem>Visual design system</CommandItem>
          <CommandItem>Components</CommandItem>
          <CommandItem>Foundations</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Actions">
          <CommandItem>Open settings</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  )
}
export function TooltipSpecimen() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Keyboard shortcuts</Button>
        </TooltipTrigger>
        <TooltipContent>Press ? to see shortcuts</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
export function ToastSpecimen() {
  return (
    <div>
      <Button variant="outline" onClick={() => toast.success("Changes saved")}>
        Show success feedback
      </Button>
    </div>
  )
}
export function MarketingNavigationSpecimen() {
  return (
    <SpecimenPanel title="Current marketing navigation">
      <p className="text-copy-14 text-muted-foreground">
        This is the existing site navigation component. Use the site header at
        desktop width and the menu button at mobile width.
      </p>
      <div className="rounded-md border border-border p-3 text-sm">
        Open Products or Resources to inspect the live menu groups.
      </div>
    </SpecimenPanel>
  )
}

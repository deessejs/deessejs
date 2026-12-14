"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Separator } from "@workspace/ui/components/separator"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { H2, Lead, Muted, P } from "@workspace/ui/components/typography"
import { SpecimenPanel } from "@/components/design-system/common"

export function AccordionSpecimen() {
  return (
    <Accordion type="single" collapsible className="max-w-2xl">
      <AccordionItem value="overview">
        <AccordionTrigger>What is included?</AccordionTrigger>
        <AccordionContent>
          <p className="text-muted-foreground">
            Related information stays beneath its own heading and can be opened
            with a keyboard.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="availability">
        <AccordionTrigger>Where is it available?</AccordionTrigger>
        <AccordionContent>Available in the shared UI package.</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
export function AvatarSpecimen() {
  return (
    <div className="flex items-center gap-5">
      <Avatar>
        <AvatarFallback>DS</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>AM</AvatarFallback>
      </Avatar>
      <div>
        <p className="text-sm font-medium">Ada Morgan</p>
        <p className="text-sm text-muted-foreground">Project maintainer</p>
      </div>
    </div>
  )
}
export function BreadcrumbSpecimen() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/design-system">Reference</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="/design-system/components">
            Components
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
export function CollapsibleSpecimen() {
  return (
    <Collapsible className="max-w-xl rounded-md border border-border p-4">
      <CollapsibleTrigger className="text-sm font-medium">
        Advanced settings
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-4 text-sm text-muted-foreground">
        Additional configuration appears in place and remains in the reading
        order.
      </CollapsibleContent>
    </Collapsible>
  )
}
export function SeparatorSpecimen() {
  return (
    <div className="grid max-w-xl gap-5">
      <div>
        <p className="text-sm font-medium">Account</p>
        <p className="text-sm text-muted-foreground">Manage profile details.</p>
      </div>
      <Separator />
      <div className="flex h-12 items-center gap-4">
        <span className="text-sm">Members</span>
        <Separator orientation="vertical" />
        <span className="text-sm">Settings</span>
      </div>
    </div>
  )
}
export function SkeletonSpecimen() {
  return (
    <div className="max-w-lg space-y-4 rounded-lg border border-border p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
export function TabsSpecimen() {
  return (
    <Tabs defaultValue="overview" className="max-w-xl">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent
        value="overview"
        className="rounded-md border border-border p-4 text-sm"
      >
        Project overview and current status.
      </TabsContent>
      <TabsContent
        value="activity"
        className="rounded-md border border-border p-4 text-sm"
      >
        Recent project activity.
      </TabsContent>
      <TabsContent
        value="settings"
        className="rounded-md border border-border p-4 text-sm"
      >
        Project preferences.
      </TabsContent>
    </Tabs>
  )
}
export function TypographySpecimen() {
  return (
    <SpecimenPanel title="Type roles">
      <div className="space-y-5">
        <H2>Section heading</H2>
        <Lead>Lead copy introduces the most important context.</Lead>
        <P>
          Body text stays comfortable to read and supports clear hierarchy
          across product surfaces.
        </P>
        <Muted>Secondary text for supporting details.</Muted>
      </div>
    </SpecimenPanel>
  )
}

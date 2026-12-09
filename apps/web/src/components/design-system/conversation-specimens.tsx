import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@workspace/ui/components/carousel"
import {
  Message,
  MessageContent,
  MessageHeader,
} from "@workspace/ui/components/message"
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import { SidebarProvider } from "@workspace/ui/components/sidebar-context"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import { Table } from "@workspace/ui/components/typography"

export function CarouselSpecimen() {
  return (
    <Carousel opts={{ align: "start" }} className="max-w-2xl">
      <CarouselContent>
        {["Foundations", "Components", "Patterns"].map((item) => (
          <CarouselItem key={item} className="basis-full sm:basis-1/2">
            <div className="rounded-lg border border-border bg-card p-6">
              <p className="text-sm font-medium">{item}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                A page in the public reference.
              </p>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="mt-4 flex gap-2">
        <CarouselPrevious className="static translate-y-0" />
        <CarouselNext className="static translate-y-0" />
      </div>
    </Carousel>
  )
}

export function MessageSpecimen() {
  return (
    <div className="max-w-lg space-y-4">
      <Message>
        <MessageContent>
          <MessageHeader>Assistant · 9:41 AM</MessageHeader>
          <Bubble>
            <BubbleContent>The preview is ready for review.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <MessageHeader>You · 9:42 AM</MessageHeader>
          <Bubble variant="secondary">
            <BubbleContent>Thanks, I will take a look.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  )
}

export function BubbleSpecimen() {
  return (
    <div className="grid max-w-lg gap-3">
      {(
        [
          "default",
          "secondary",
          "muted",
          "tinted",
          "outline",
          "destructive",
        ] as const
      ).map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>
            {variant === "destructive"
              ? "This action needs attention."
              : `A ${variant} message surface.`}
          </BubbleContent>
        </Bubble>
      ))}
    </div>
  )
}

export function SidebarSpecimen() {
  return (
    <SidebarProvider className="min-h-72 overflow-hidden rounded-lg border border-border">
      <Sidebar collapsible="none" className="relative h-72">
        <SidebarHeader>
          <p className="px-2 text-sm font-medium">Acme workspace</p>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive>Overview</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>Members</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>Settings</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <div className="p-6 text-sm text-muted-foreground">
        Selected workspace page
      </div>
    </SidebarProvider>
  )
}

export function TableSpecimen() {
  return (
    <div className="overflow-x-auto">
      <Table>
        <caption className="mb-3 text-left text-muted-foreground">
          Example comparison table
        </caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="p-3">
              Capability
            </th>
            <th scope="col" className="p-3">
              Community
            </th>
            <th scope="col" className="p-3">
              Pro
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <th scope="row" className="p-3 font-medium">
              Projects
            </th>
            <td className="p-3">1</td>
            <td className="p-3">Unlimited</td>
          </tr>
          <tr>
            <th scope="row" className="p-3 font-medium">
              Support
            </th>
            <td className="p-3">Community</td>
            <td className="p-3">Priority</td>
          </tr>
        </tbody>
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">
        Synthetic content for demonstrating table hierarchy.
      </p>
    </div>
  )
}

import type { ComponentSlug } from "@/components/design-system/data"

type Usage = { imports: string; example: string }

const componentUsage = {
  accordion: [
    "Accordion, AccordionContent, AccordionItem, AccordionTrigger",
    `<Accordion type="single" collapsible>\n  <AccordionItem value="overview">\n    <AccordionTrigger>What is included?</AccordionTrigger>\n    <AccordionContent>Available in the shared UI package.</AccordionContent>\n  </AccordionItem>\n</Accordion>`,
  ],
  avatar: [
    "Avatar, AvatarFallback",
    `<Avatar><AvatarFallback>DS</AvatarFallback></Avatar>`,
  ],
  badge: [
    "Badge",
    `<div className="flex gap-3">\n  <Badge>Ready</Badge>\n  <Badge variant="warning">Needs review</Badge>\n</div>`,
  ],
  breadcrumb: [
    "Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator",
    `<Breadcrumb>\n  <BreadcrumbList>\n    <BreadcrumbItem><BreadcrumbLink href="/design-system">Reference</BreadcrumbLink></BreadcrumbItem>\n    <BreadcrumbSeparator />\n    <BreadcrumbItem><BreadcrumbPage>Components</BreadcrumbPage></BreadcrumbItem>\n  </BreadcrumbList>\n</Breadcrumb>`,
  ],
  bubble: [
    "Bubble, BubbleContent",
    `<Bubble variant="secondary"><BubbleContent>A message surface.</BubbleContent></Bubble>`,
  ],
  button: [
    "Button",
    `<div className="flex flex-wrap gap-3">\n  <Button>Default</Button>\n  <Button variant="secondary">Secondary</Button>\n  <Button variant="outline">Outline</Button>\n  <Button variant="ghost">Ghost</Button>\n  <Button variant="destructive">Delete project</Button>\n  <Button variant="link">Link</Button>\n</div>\n<div className="mt-4 flex flex-wrap items-center gap-3">\n  <Button size="xs">Extra small</Button>\n  <Button size="sm">Small</Button>\n  <Button size="default">Default</Button>\n  <Button size="lg">Large</Button>\n</div>\n<div className="mt-4 flex flex-wrap gap-3">\n  <Button disabled>Unavailable</Button>\n  <Button variant="destructive" disabled>Delete unavailable</Button>\n</div>`,
  ],
  card: [
    "Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle",
    `<Card>\n  <CardHeader>\n    <CardTitle>Workspace settings</CardTitle>\n    <CardDescription>Manage members and project details.</CardDescription>\n  </CardHeader>\n  <CardContent>A card keeps related content together.</CardContent>\n  <CardFooter><Button variant="outline">Open settings</Button></CardFooter>\n</Card>`,
  ],
  carousel: [
    "Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious",
    `<Carousel opts={{ align: "start" }}>\n  <CarouselContent>\n    {["Foundations", "Components", "Patterns"].map((item) => (\n      <CarouselItem key={item}><div>{item}</div></CarouselItem>\n    ))}\n  </CarouselContent>\n  <CarouselPrevious />\n  <CarouselNext />\n</Carousel>`,
  ],
  "code-block": [
    "CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle",
    `<CodeBlock>\n  <CodeBlockHeader>\n    <CodeBlockTitle>output.log</CodeBlockTitle>\n    <CodeBlockActions><CodeBlockCopyButton value="Install complete." /></CodeBlockActions>\n  </CodeBlockHeader>\n  <CodeBlockContent>Install complete.</CodeBlockContent>\n</CodeBlock>`,
  ],
  checkbox: [
    "Checkbox",
    `<label className="flex items-center gap-3">\n  <Checkbox defaultChecked />\n  <span>Include documentation</span>\n</label>`,
  ],
  collapsible: [
    "Collapsible, CollapsibleContent, CollapsibleTrigger",
    `<Collapsible className="rounded-md border p-4">\n  <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>\n  <CollapsibleContent className="pt-4">Additional configuration.</CollapsibleContent>\n</Collapsible>`,
  ],
  command: [
    "Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList",
    `<Command>\n  <CommandInput placeholder="Search projects" />\n  <CommandList>\n    <CommandEmpty>No projects found.</CommandEmpty>\n    <CommandGroup heading="Projects"><CommandItem>DeesseJS</CommandItem></CommandGroup>\n  </CommandList>\n</Command>`,
  ],
  dialog: [
    "Button",
    `<Dialog>\n  <DialogTrigger asChild><Button>Open settings</Button></DialogTrigger>\n  <DialogContent>\n    <DialogHeader><DialogTitle>Project settings</DialogTitle><DialogDescription>Update project details.</DialogDescription></DialogHeader>\n  </DialogContent>\n</Dialog>`,
  ],
  "dropdown-menu": [
    "Button",
    `<DropdownMenu>\n  <DropdownMenuTrigger asChild><Button variant="outline">Project actions</Button></DropdownMenuTrigger>\n  <DropdownMenuContent>\n    <DropdownMenuItem>Open project</DropdownMenuItem>\n    <DropdownMenuSeparator />\n    <DropdownMenuItem variant="destructive">Delete project</DropdownMenuItem>\n  </DropdownMenuContent>\n</DropdownMenu>`,
  ],
  field: [
    "Field, FieldContent, FieldDescription, FieldLabel, FieldTitle, FieldGroup, FieldLegend, FieldSet",
    `<FieldSet>\n  <FieldLegend>Contact details</FieldLegend>\n  <FieldGroup>\n    <Field>\n      <FieldLabel htmlFor="email"><FieldTitle>Email address</FieldTitle></FieldLabel>\n      <FieldContent><Input id="email" type="email" placeholder="you@example.com" /><FieldDescription>Used for account notifications.</FieldDescription></FieldContent>\n    </Field>\n  </FieldGroup>\n</FieldSet>`,
  ],
  input: [
    "Input",
    `<Input aria-label="Project name" placeholder="My project" />`,
  ],
  "input-group": [
    "InputGroup, InputGroupAddon, InputGroupInput",
    `<InputGroup>\n  <InputGroupAddon>https://</InputGroupAddon>\n  <InputGroupInput aria-label="Website address" placeholder="example.com" />\n</InputGroup>`,
  ],
  label: [
    "Label, Input",
    `<div className="grid gap-2">\n  <Label htmlFor="workspace-name">Workspace name</Label>\n  <Input id="workspace-name" placeholder="DeesseJS" />\n</div>`,
  ],
  message: [
    "Message, MessageContent, MessageHeader, Bubble, BubbleContent",
    `<Message>\n  <MessageContent>\n    <MessageHeader>Assistant · 9:41 AM</MessageHeader>\n    <Bubble><BubbleContent>The preview is ready for review.</BubbleContent></Bubble>\n  </MessageContent>\n</Message>`,
  ],
  "navigation-menu": [
    "NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList",
    `<NavigationMenu>\n  <NavigationMenuList>\n    <NavigationMenuItem><NavigationMenuLink asChild><Link href="/design-system">Overview</Link></NavigationMenuLink></NavigationMenuItem>\n    <NavigationMenuItem><NavigationMenuLink asChild><Link href="/design-system/components">Components</Link></NavigationMenuLink></NavigationMenuItem>\n  </NavigationMenuList>\n</NavigationMenu>`,
  ],
  popover: [
    "Button",
    `<Popover>\n  <PopoverTrigger asChild><Button variant="outline">Project details</Button></PopoverTrigger>\n  <PopoverContent>Settings for the current project.</PopoverContent>\n</Popover>`,
  ],
  select: [
    "Select, SelectContent, SelectItem, SelectTrigger, SelectValue",
    `<Select defaultValue="starter">\n  <SelectTrigger aria-label="Plan"><SelectValue placeholder="Choose a plan" /></SelectTrigger>\n  <SelectContent>\n    <SelectItem value="starter">Starter</SelectItem>\n    <SelectItem value="team">Team</SelectItem>\n    <SelectItem value="enterprise" disabled>Enterprise, unavailable</SelectItem>\n  </SelectContent>\n</Select>`,
  ],
  separator: [
    "Separator",
    `<div>\n  <p className="font-medium">Account</p>\n  <p className="text-muted-foreground">Manage profile details.</p>\n</div>\n<Separator />\n<div className="flex items-center gap-4"><span>Members</span><Separator orientation="vertical" /><span>Settings</span></div>`,
  ],
  sheet: [
    "Button",
    `<Sheet>\n  <SheetTrigger asChild><Button variant="outline">Open preferences</Button></SheetTrigger>\n  <SheetContent><SheetHeader><SheetTitle>Preferences</SheetTitle><SheetDescription>Manage workspace settings.</SheetDescription></SheetHeader></SheetContent>\n</Sheet>`,
  ],
  sidebar: [
    "SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem",
    `<SidebarProvider>\n  <Sidebar collapsible="none">\n    <SidebarHeader>Acme workspace</SidebarHeader>\n    <SidebarContent><SidebarGroup><SidebarGroupLabel>Workspace</SidebarGroupLabel>\n      <SidebarMenu><SidebarMenuItem><SidebarMenuButton isActive>Overview</SidebarMenuButton></SidebarMenuItem></SidebarMenu>\n    </SidebarGroup></SidebarContent>\n  </Sidebar>\n</SidebarProvider>`,
  ],
  "site-header": [
    "SiteHeader, SiteLogo",
    `<SiteHeader\n  brandSlot={<a href="/"> <SiteLogo /> DeesseJS</a>}\n  leftSlot={<span>Visual reference</span>}\n  rightSlot={<Button size="sm" variant="outline">Sign in</Button>}\n/>`,
  ],
  skeleton: [
    "Skeleton",
    `<div className="space-y-4 rounded-lg border p-5">\n  <div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><Skeleton className="h-3 w-1/3" /></div>\n  <Skeleton className="h-24 w-full" />\n</div>`,
  ],
  sonner: [
    "Button",
    `<Button variant="outline" onClick={() => toast.success("Changes saved")}>Show success feedback</Button>`,
  ],
  switch: [
    "Switch",
    `<label className="flex items-center justify-between gap-5">\n  <span>Enable notifications</span>\n  <Switch defaultChecked aria-label="Enable notifications" />\n</label>`,
  ],
  tabs: [
    "Tabs, TabsContent, TabsList, TabsTrigger",
    `<Tabs defaultValue="overview">\n  <TabsList><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="activity">Activity</TabsTrigger></TabsList>\n  <TabsContent value="overview">Project overview and current status.</TabsContent>\n  <TabsContent value="activity">Recent project activity.</TabsContent>\n</Tabs>`,
  ],
  textarea: [
    "Textarea",
    `<Textarea aria-label="Project description" placeholder="Add a short description" />`,
  ],
  tooltip: [
    "Button",
    `<TooltipProvider><Tooltip><TooltipTrigger asChild><Button variant="outline">Save</Button></TooltipTrigger><TooltipContent>Save project changes</TooltipContent></Tooltip></TooltipProvider>`,
  ],
  typography: [
    "H2, Lead, Muted, P",
    `<div className="space-y-5">\n  <H2>Section heading</H2>\n  <Lead>Lead copy introduces important context.</Lead>\n  <P>Body text supports clear hierarchy across product surfaces.</P>\n  <Muted>Supporting details.</Muted>\n</div>`,
  ],
  "marketing-navigation": [
    "NavSections",
    `<NavSections pathname="/design-system" variant="desktop" />\n<NavSections pathname="/design-system" variant="mobile" />`,
  ],
  table: [
    "Table",
    `<Table>\n  <thead><tr><th scope="col">Capability</th><th scope="col">Community</th><th scope="col">Pro</th></tr></thead>\n  <tbody><tr><th scope="row">Projects</th><td>1</td><td>Unlimited</td></tr></tbody>\n</Table>`,
  ],
} satisfies Record<ComponentSlug, readonly [string, string]>

export function getComponentUsage(slug: ComponentSlug): Usage {
  const [names, example] = componentUsage[slug]
  const overrides: Partial<Record<ComponentSlug, string>> = {
    card: `import { Button } from "@workspace/ui/components/button"\nimport { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@workspace/ui/components/card"`,
    "code-block": `import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from "@workspace/ui/components/code-block"`,
    dialog: `import { Button } from "@workspace/ui/components/button"\nimport { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@workspace/ui/components/dialog"\nimport { Input } from "@workspace/ui/components/input"\nimport { Label } from "@workspace/ui/components/label"`,
    "dropdown-menu": `import { Button } from "@workspace/ui/components/button"\nimport { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"`,
    field: `import { Input } from "@workspace/ui/components/input"\nimport { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@workspace/ui/components/field"\nimport { FieldGroup, FieldLegend, FieldSet } from "@workspace/ui/components/field-layout"`,
    popover: `import { Button } from "@workspace/ui/components/button"\nimport { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@workspace/ui/components/popover"`,
    sheet: `import { Button } from "@workspace/ui/components/button"\nimport { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@workspace/ui/components/sheet"`,
    tooltip: `import { Button } from "@workspace/ui/components/button"\nimport { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@workspace/ui/components/tooltip"`,
    typography: `import { H2, Lead, Muted, P } from "@workspace/ui/components/typography"`,
    table: `import { Table } from "@workspace/ui/components/typography"`,
    "marketing-navigation": `import { NavSections } from "@/components/headers/nav-sections"`,
    sidebar: `import { SidebarProvider } from "@workspace/ui/components/sidebar-context"\nimport { Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@workspace/ui/components/sidebar"`,
    "site-header": `import { Button } from "@workspace/ui/components/button"\nimport { SiteHeader, SiteLogo } from "@workspace/ui/components/site-header"`,
    "navigation-menu": `import Link from "next/link"\nimport { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from "@workspace/ui/components/navigation-menu"`,
    button: `import { Button } from "@workspace/ui/components/button"`,
  }
  const imports =
    overrides[slug] ??
    `import { ${names} } from "@workspace/ui/components/${slug}"`
  return { imports, example }
}

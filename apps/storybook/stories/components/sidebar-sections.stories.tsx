import type { Meta, StoryObj } from "@storybook/react-vite"
import { Input } from "@workspace/ui/components/input"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarProvider,
  SidebarSeparator,
} from "@workspace/ui/components/sidebar"

const meta = {
  title: "Components/Sidebar Sections",
  component: SidebarHeader,
  tags: ["autodocs"],
  argTypes: {
    children: { control: "text", name: "Header", description: "Text shown in the sidebar header." },
  },
} satisfies Meta<typeof SidebarHeader>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { children: "Workspace" },
  render: (args) => (
    <SidebarProvider defaultOpen>
      <Sidebar>
        <SidebarHeader>{args.children}</SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Filter projects</SidebarGroupLabel>
            <Input placeholder="Search projects" />
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="text-sm text-muted-foreground">
          Team settings
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  ),
}

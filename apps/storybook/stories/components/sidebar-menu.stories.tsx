import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"

const meta = {
  title: "Components/Sidebar Menu",
  component: SidebarMenu,
  tags: ["autodocs"],
  argTypes: {
    children: {
      control: "text",
      name: "Active item",
      description: "Text shown for the active menu item.",
    },
  },
} satisfies Meta<typeof SidebarMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { children: "Overview" },
  render: (args) => (
    <SidebarProvider defaultOpen>
      <Sidebar>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive>{args.children}</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>
                  Settings
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  ),
}

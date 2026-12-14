import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@workspace/ui/components/button"
import { SidebarProvider } from "@workspace/ui/components/sidebar-context"
import {
  Sidebar,
  SidebarInset,
  SidebarRail,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar-shell"
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
} from "@workspace/ui/components/sidebar-sections"

const meta = {
  title: "Components/Sidebar Shell",
  component: Sidebar,
  tags: ["autodocs"],
  argTypes: {
    side: {
      control: "inline-radio",
      options: ["left", "right"],
      description: "Edge of the viewport where the sidebar sits.",
    },
    variant: {
      control: "inline-radio",
      options: ["sidebar", "floating", "inset"],
      description: "Sidebar surface treatment.",
    },
    collapsible: {
      control: "inline-radio",
      options: ["offcanvas", "icon", "none"],
      description: "How the sidebar responds when collapsed.",
    },
  },
} satisfies Meta<typeof Sidebar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { side: "left", variant: "sidebar", collapsible: "offcanvas" },
  render: (args) => (
    <SidebarProvider defaultOpen>
      <Sidebar {...args}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-h-48 p-4">
        <SidebarTrigger aria-label="Toggle sidebar" />
        <Button className="ml-2" variant="outline">
          Content area
        </Button>
      </SidebarInset>
    </SidebarProvider>
  ),
}

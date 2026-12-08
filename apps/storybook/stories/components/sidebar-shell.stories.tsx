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
} satisfies Meta<typeof Sidebar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <SidebarProvider defaultOpen>
      <Sidebar>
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

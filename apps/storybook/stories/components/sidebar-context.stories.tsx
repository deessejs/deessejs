import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@workspace/ui/components/button"
import {
  SidebarProvider,
  useSidebar,
} from "@workspace/ui/components/sidebar-context"

const meta = {
  title: "Components/Sidebar Context",
  component: SidebarProvider,
  tags: ["autodocs"],
} satisfies Meta<typeof SidebarProvider>
export default meta
type Story = StoryObj<typeof meta>

function SidebarState() {
  const { open, toggleSidebar } = useSidebar()
  return (
    <Button onClick={toggleSidebar} variant="outline">
      Sidebar is {open ? "open" : "closed"}
    </Button>
  )
}

export const Default: Story = {
  render: () => (
    <SidebarProvider>
      <SidebarState />
    </SidebarProvider>
  ),
}

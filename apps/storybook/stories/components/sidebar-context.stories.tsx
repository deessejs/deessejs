import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  SidebarProvider,
  useSidebar,
} from "@workspace/ui/components/sidebar-context"

const meta = {
  title: "Components/Sidebar Context",
  component: SidebarProvider,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the sidebar is open." },
    onOpenChange: { control: false },
  },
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
  args: { open: true },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
      <SidebarProvider
        {...args}
        open={open}
        onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}
      >
        <SidebarState />
      </SidebarProvider>
    )
  },
}

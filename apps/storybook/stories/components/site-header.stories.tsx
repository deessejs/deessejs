import type { Meta, StoryObj } from "@storybook/react-vite"
import { SiteHeader } from "@workspace/ui/components/site-header"

const meta = {
  title: "Components/SiteHeader",
  component: SiteHeader,
  tags: ["autodocs"],
  argTypes: {
    brandSlot: { control: "text", description: "Brand shown in the desktop header." },
    leftSlot: { control: "text", description: "Desktop navigation content." },
    rightSlot: { control: "text", description: "Desktop action content." },
  },
} satisfies Meta<typeof SiteHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    brandSlot: "DeesseJS",
    mobileBrandSlot: "DeesseJS",
    leftSlot: "Home · Templates · Docs",
    rightSlot: "Sign in",
    mobileActionSlot: "Sidebar",
    mobileMenuSlot: "Home · Templates · Docs · Sign in",
  },
  render: (args) => <SiteHeader {...args} />,
}

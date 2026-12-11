import type { Meta, StoryObj } from "@storybook/react-vite"
import { SiteHeader } from "@workspace/ui/components/site-header"

const meta = {
  title: "Components/SiteHeader",
  component: SiteHeader,
  tags: ["autodocs"],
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

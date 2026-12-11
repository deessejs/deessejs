import type { Meta, StoryObj } from "@storybook/react-vite"
import { SiteHeader } from "@/components/headers/site-header"
import { Button } from "@workspace/ui/components/button"

const meta = {
  title: "Sections/Header",
  component: SiteHeader,
  tags: ["autodocs"],
} satisfies Meta<typeof SiteHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    rightSlot: <Button variant="outline">Log in</Button>,
    mobileMenuSlot: <Button className="w-full">Get started</Button>,
  },
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppFooter } from "@/components/footers/app-footer"

const meta = {
  title: "Sections/Footer",
  component: AppFooter,
  tags: ["autodocs"],
} satisfies Meta<typeof AppFooter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <AppFooter />,
}

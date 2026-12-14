import type { Meta, StoryObj } from "@storybook/react-vite"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"

const meta = {
  title: "Components/Label",
  component: Label,
  tags: ["autodocs"],
  argTypes: {
    children: {
      control: "text",
      name: "Label",
      description: "Text associated with the form control.",
    },
  },
} satisfies Meta<typeof Label>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  args: { children: "Enable notifications" },
  render: (args) => (
    <div className="flex items-center gap-2">
      <Switch id="notifications" defaultChecked />
      <Label htmlFor="notifications">{args.children}</Label>
    </div>
  ),
}

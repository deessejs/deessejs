import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"

const meta = {
  title: "Components/Switch",
  component: Switch,
  tags: ["autodocs"],
  argTypes: {
    checked: { control: "boolean", description: "Whether the switch is on." },
    disabled: { control: "boolean", description: "Prevents changing the state." },
    onCheckedChange: { control: false },
  },
} satisfies Meta<typeof Switch>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { checked: true, disabled: false, "aria-label": "Airplane mode" },
  render: function Render(args) {
    const [{ checked }, updateArgs] = useArgs<{ checked: boolean }>()
    return (
      <Switch
        {...args}
        checked={checked}
        onCheckedChange={(nextChecked) => updateArgs({ checked: nextChecked })}
      />
    )
  },
}

export const Default: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch id="airplane-mode" defaultChecked />
      <Label htmlFor="airplane-mode">Airplane mode</Label>
    </div>
  ),
}

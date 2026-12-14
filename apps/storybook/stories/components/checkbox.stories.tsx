import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  argTypes: {
    checked: { control: "boolean", description: "Whether the checkbox is selected." },
    disabled: { control: "boolean", description: "Prevents changing the selection." },
    onCheckedChange: { control: false },
  },
} satisfies Meta<typeof Checkbox>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { checked: false, disabled: false },
  render: function Render(args) {
    const [{ checked }, updateArgs] = useArgs<{ checked: boolean }>()
    return (
      <div className="flex items-center gap-2">
        <Checkbox
          {...args}
          id="terms-playground"
          checked={checked}
          onCheckedChange={(nextChecked) => updateArgs({ checked: nextChecked === true })}
        />
        <Label htmlFor="terms-playground">Accept the terms and conditions</Label>
      </div>
    )
  },
}

export const Default: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Checkbox id="terms" defaultChecked />
      <Label htmlFor="terms">Accept the terms and conditions</Label>
    </div>
  ),
}

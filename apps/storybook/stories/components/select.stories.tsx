import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

const meta = {
  title: "Components/Select",
  component: Select,
  tags: ["autodocs"],
  argTypes: {
    value: {
      control: "select",
      options: ["react", "vue", "svelte"],
      description: "Selected framework.",
    },
    disabled: { control: "boolean", description: "Prevents changing the selection." },
    onValueChange: { control: false },
  },
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { value: "react", disabled: false },
  render: function Render(args) {
    const [{ value }, updateArgs] = useArgs<{ value: string }>()
    return (
      <Select
        {...args}
        value={value}
        onValueChange={(nextValue) => updateArgs({ value: nextValue })}
      >
        <SelectTrigger className="w-52">
          <SelectValue placeholder="Choose a framework" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="react">React</SelectItem>
          <SelectItem value="vue">Vue</SelectItem>
          <SelectItem value="svelte">Svelte</SelectItem>
        </SelectContent>
      </Select>
    )
  },
}

export const Default: Story = {
  render: () => (
    <Select defaultValue="react">
      <SelectTrigger className="w-52">
        <SelectValue placeholder="Choose a framework" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="react">React</SelectItem>
        <SelectItem value="vue">Vue</SelectItem>
        <SelectItem value="svelte">Svelte</SelectItem>
      </SelectContent>
    </Select>
  ),
}

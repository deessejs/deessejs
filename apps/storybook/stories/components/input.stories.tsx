import type { Meta, StoryObj } from "@storybook/react-vite"
import { Input } from "@workspace/ui/components/input"

const meta = {
  title: "Components/Input",
  component: Input,
  tags: ["!autodocs"],
  argTypes: {
    type: {
      control: "select",
      options: ["text", "email", "password", "search", "number", "url"],
      description: "Browser input type.",
    },
    placeholder: { control: "text", description: "Hint shown before text is entered." },
    disabled: { control: "boolean", description: "Prevents text entry." },
  },
} satisfies Meta<typeof Input>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { type: "text", placeholder: "Enter a value", disabled: false },
}

export const States: Story = {
  render: () => (
    <div className="grid w-full max-w-sm gap-3">
      <Input placeholder="Your name" />
      <Input type="email" defaultValue="hello@deessejs.com" />
      <Input disabled placeholder="Disabled" />
    </div>
  ),
}

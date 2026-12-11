import type { Meta, StoryObj } from "@storybook/react-vite"
import { Textarea } from "@workspace/ui/components/textarea"

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  argTypes: {
    placeholder: { control: "text", description: "Hint shown before text is entered." },
    rows: {
      control: { type: "number", min: 2, max: 12, step: 1 },
      description: "Visible text rows.",
    },
    disabled: { control: "boolean", description: "Prevents text entry." },
  },
} satisfies Meta<typeof Textarea>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { placeholder: "Write a message...", rows: 4, disabled: false },
}

export const Default: Story = {
  render: () => (
    <Textarea className="max-w-sm" placeholder="Write a message..." />
  ),
}

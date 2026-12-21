import type { Meta, StoryObj } from "@storybook/react-vite"
import { Separator } from "@workspace/ui/components/separator"

const meta = {
  title: "Components/Separator",
  component: Separator,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "inline-radio",
      options: ["horizontal", "vertical"],
      description: "Direction of the dividing line.",
    },
    decorative: {
      control: "boolean",
      description: "Whether assistive technology ignores the separator.",
    },
  },
} satisfies Meta<typeof Separator>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { orientation: "horizontal", decorative: true },
  render: (args) => args.orientation === "vertical" ? (
    <div className="flex h-10 items-center gap-4">
      <span>Overview</span><Separator {...args} /><span>Settings</span>
    </div>
  ) : (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <span>Overview</span><Separator {...args} /><span>Settings</span>
    </div>
  ),
}

export const Orientations: Story = {
  render: () => (
    <div className="flex h-10 items-center gap-4">
      <span>Overview</span>
      <Separator orientation="vertical" />
      <span>Settings</span>
      <Separator orientation="vertical" />
      <span>Help</span>
    </div>
  ),
}

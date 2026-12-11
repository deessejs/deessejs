import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

const meta = {
  title: "Components/Popover",
  component: Popover,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the popover is open." },
    onOpenChange: { control: false },
  },
} satisfies Meta<typeof Popover>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { open: false },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
        <Popover
          {...args}
          open={open}
          onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}
        >
        <PopoverTrigger asChild><Button variant="outline">Open details</Button></PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Workspace</PopoverTitle>
            <PopoverDescription>Invite your team to collaborate.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    )
  },
}

export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Open details</Button>
      </PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Workspace</PopoverTitle>
          <PopoverDescription>
            Invite your team to collaborate.
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
}

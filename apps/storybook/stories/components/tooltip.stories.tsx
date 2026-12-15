import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"

const meta = {
  title: "Components/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the tooltip is visible." },
    onOpenChange: { control: false },
  },
} satisfies Meta<typeof Tooltip>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { open: false },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
      <TooltipProvider>
        <Tooltip {...args} open={open} onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}>
          <TooltipTrigger asChild><Button variant="outline">Hover or focus</Button></TooltipTrigger>
          <TooltipContent>Helpful additional context</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  },
}

export const Default: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Hover or focus</Button>
        </TooltipTrigger>
        <TooltipContent>Helpful additional context</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"

const meta = {
  title: "Components/Collapsible",
  component: Collapsible,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the content is expanded." },
    onOpenChange: { control: false },
  },
} satisfies Meta<typeof Collapsible>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { open: false },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
      <Collapsible
        {...args}
        open={open}
        onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}
        className="w-full max-w-sm space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Recent activity</span>
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm">
              Toggle
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="rounded-md border p-3 text-sm">
          Your workspace is up to date.
        </CollapsibleContent>
      </Collapsible>
    )
  },
}

export const Default: Story = {
  render: () => (
    <Collapsible className="w-full max-w-sm space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Recent activity</span>
        <CollapsibleTrigger asChild>
          <Button variant="outline" size="sm">
            Toggle
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="rounded-md border p-3 text-sm">
        Your workspace is up to date.
      </CollapsibleContent>
    </Collapsible>
  ),
}

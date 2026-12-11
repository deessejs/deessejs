import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"

const meta = {
  title: "Components/Sheet",
  component: Sheet,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the sheet is open." },
    onOpenChange: { control: false },
  },
} satisfies Meta<typeof Sheet>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { open: false },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
        <Sheet
          {...args}
          open={open}
          onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}
        >
        <SheetTrigger asChild><Button variant="outline">Open sheet</Button></SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Quick links for your workspace.</SheetDescription>
          </SheetHeader>
          <nav className="grid gap-3 px-4 text-sm">
            <a href="#">Overview</a>
            <a href="#">Components</a>
            <a href="#">Settings</a>
          </nav>
        </SheetContent>
      </Sheet>
    )
  },
}

export const RightSide: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Open sheet</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Quick links for your workspace.</SheetDescription>
        </SheetHeader>
        <nav className="grid gap-3 px-4 text-sm">
          <a href="#">Overview</a>
          <a href="#">Components</a>
          <a href="#">Settings</a>
        </nav>
      </SheetContent>
    </Sheet>
  ),
}

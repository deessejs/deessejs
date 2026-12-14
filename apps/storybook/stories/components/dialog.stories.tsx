import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"

const meta = {
  title: "Components/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  argTypes: {
    open: { control: "boolean", description: "Whether the dialog is open." },
    onOpenChange: { control: false },
  },
} satisfies Meta<typeof Dialog>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { open: false },
  render: function Render(args) {
    const [{ open }, updateArgs] = useArgs<{ open: boolean }>()
    return (
        <Dialog
          {...args}
          open={open}
          onOpenChange={(nextOpen) => updateArgs({ open: nextOpen })}
        >
        <DialogTrigger asChild><Button variant="outline">Open dialog</Button></DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save changes?</DialogTitle>
            <DialogDescription>Your updates are ready to save.</DialogDescription>
          </DialogHeader>
          <DialogFooter><Button>Save changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Open dialog</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save changes?</DialogTitle>
          <DialogDescription>
            Your changes will be visible to everyone in this workspace.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

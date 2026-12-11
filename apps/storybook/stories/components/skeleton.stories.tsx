import type { Meta, StoryObj } from "@storybook/react-vite"
import { Skeleton } from "@workspace/ui/components/skeleton"

const meta = {
  title: "Components/Skeleton",
  component: Skeleton,
  tags: ["autodocs"],
  argTypes: {
    className: {
      control: "select",
      options: ["text", "avatar", "card"],
      mapping: {
        text: "h-4 w-3/4",
        avatar: "size-12 rounded-full",
        card: "h-32 w-full rounded-md",
      },
      description: "Common placeholder shape classes.",
    },
  },
} satisfies Meta<typeof Skeleton>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { className: "text" },
}

export const LoadingCard: Story = {
  render: () => (
    <div className="flex w-full max-w-sm items-center gap-4">
      <Skeleton className="size-12 rounded-full" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  ),
}

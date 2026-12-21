import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"

const miraAvatar = new URL("../assets/avatars/mira.svg", import.meta.url).href
const julesAvatar = new URL("../assets/avatars/jules.svg", import.meta.url).href

const meta = {
  title: "Components/Avatar",
  component: Avatar,
  tags: ["!autodocs"],
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["default", "sm", "lg"],
      description: "Avatar dimensions.",
    },
  },
} satisfies Meta<typeof Avatar>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { size: "default" },
  render: (args) => (
    <Avatar {...args}>
      <AvatarFallback>MC</AvatarFallback>
    </Avatar>
  ),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar size="sm">
        <AvatarFallback>SM</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>JD</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>LG</AvatarFallback>
      </Avatar>
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>BK</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+3</AvatarGroupCount>
      </AvatarGroup>
    </div>
  ),
}

export const LocalImages: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <figure className="flex items-center gap-2">
        <Avatar>
          <AvatarImage
            src={miraAvatar}
            alt="Illustrated portrait of Mira Chen"
          />
          <AvatarFallback>MC</AvatarFallback>
        </Avatar>
        <figcaption className="text-label-14">Mira Chen</figcaption>
      </figure>
      <figure className="flex items-center gap-2">
        <Avatar>
          <AvatarImage
            src={julesAvatar}
            alt="Illustrated portrait of Jules Rivera"
          />
          <AvatarFallback>JR</AvatarFallback>
        </Avatar>
        <figcaption className="text-label-14">Jules Rivera</figcaption>
      </figure>
    </div>
  ),
}

export const InitialsFallback: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar>
        <AvatarFallback>MC</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>JR</AvatarFallback>
      </Avatar>
    </div>
  ),
}

export const AvatarWithText: Story = {
  render: () => (
    <article className="flex items-center gap-3">
      <Avatar aria-hidden="true">
        <AvatarImage src={miraAvatar} alt="" />
        <AvatarFallback>MC</AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-0.5">
        <p className="text-label-14 font-medium text-foreground">Mira Chen</p>
        <p className="text-label-12 text-muted-foreground">
          Product Writer <span aria-hidden="true">·</span>{" "}
          <time dateTime="2026-12-10">Dec 10, 2026</time>
        </p>
      </div>
    </article>
  ),
}

export const AvatarWithTooltip: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            role="img"
            aria-label="Mira Chen"
            tabIndex={0}
            className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Avatar aria-hidden="true">
              <AvatarImage src={miraAvatar} alt="" />
              <AvatarFallback>MC</AvatarFallback>
            </Avatar>
          </span>
        </TooltipTrigger>
        <TooltipContent>Mira Chen</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
}

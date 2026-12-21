import type { Meta, StoryObj } from "@storybook/react-vite"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@workspace/ui/components/carousel"
import {
  CarouselNext,
  CarouselPrevious,
} from "@workspace/ui/components/carousel-controls"

const meta = {
  title: "Components/Carousel Controls",
  component: CarouselPrevious,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "destructive", "link"],
      description: "Button treatment for the previous-slide control.",
    },
    size: {
      control: "select",
      options: [
        "xs",
        "sm",
        "default",
        "lg",
        "icon",
        "icon-xs",
        "icon-sm",
        "icon-lg",
      ],
      description: "Button size.",
    },
  },
} satisfies Meta<typeof CarouselPrevious>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { variant: "outline", size: "icon" },
  render: (args) => (
    <Carousel className="mx-12 w-full max-w-lg">
      <CarouselContent>
        {[1, 2, 3].map((item) => (
          <CarouselItem key={item}>
            <Card>
              <CardContent className="flex h-36 items-center justify-center text-3xl font-semibold">
                {item}
              </CardContent>
            </Card>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious {...args} />
      <CarouselNext />
    </Carousel>
  ),
}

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
} satisfies Meta<typeof CarouselPrevious>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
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
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  ),
}

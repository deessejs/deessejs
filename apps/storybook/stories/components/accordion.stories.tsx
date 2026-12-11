import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

const meta = {
  title: "Components/Accordion",
  component: Accordion,
  tags: ["autodocs"],
  argTypes: {
    type: {
      control: "inline-radio",
      options: ["single", "multiple"],
      description: "How many items may stay open.",
    },
  },
} satisfies Meta<typeof Accordion>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  args: { type: "single" },
  render: (args) => {
    const items = (
      <>
        <AccordionItem value="one">
          <AccordionTrigger>What is DeesseJS?</AccordionTrigger>
          <AccordionContent>
            A TypeScript toolkit for building full-stack applications.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionTrigger>Can I customize the theme?</AccordionTrigger>
          <AccordionContent>
            Yes. The shared design tokens support both light and dark modes.
          </AccordionContent>
        </AccordionItem>
      </>
    )

    return args.type === "single" ? (
      <Accordion type="single" collapsible className="w-full max-w-lg">
        {items}
      </Accordion>
    ) : (
      <Accordion type="multiple" className="w-full max-w-lg">
        {items}
      </Accordion>
    )
  },
}

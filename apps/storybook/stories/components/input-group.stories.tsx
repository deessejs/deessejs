import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@workspace/ui/components/input-group"

const meta = {
  title: "Components/InputGroup",
  component: InputGroup,
  tags: ["autodocs"],
  argTypes: {
    className: {
      control: "select",
      options: ["compact", "wide"],
      mapping: { compact: "max-w-xs", wide: "max-w-sm" },
      description: "Width of the input group.",
    },
    "aria-label": { control: "text", description: "Accessible name for the grouped input." },
  },
} satisfies Meta<typeof InputGroup>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { className: "wide", "aria-label": "Website address" },
  render: (args) => (
    <InputGroup {...args}>
      <InputGroupAddon><InputGroupText>https://</InputGroupText></InputGroupAddon>
      <InputGroupInput aria-label="Website" placeholder="example.com" />
    </InputGroup>
  ),
}

export const WithPrefix: Story = {
  render: () => (
    <InputGroup className="max-w-sm">
      <InputGroupAddon>
        <InputGroupText>https://</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput aria-label="Website" placeholder="example.com" />
    </InputGroup>
  ),
}

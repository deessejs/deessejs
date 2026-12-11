import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

const meta = {
  title: "Components/Field",
  component: Field,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "inline-radio",
      options: ["vertical", "horizontal", "responsive"],
      description: "Arrangement of the field label and control.",
    },
  },
} satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <Field {...args} className="max-w-sm">
      <FieldLabel htmlFor="playground-email">Email address</FieldLabel>
      <Input id="playground-email" type="email" placeholder="you@example.com" />
      <FieldDescription>We will only use this to contact you about your account.</FieldDescription>
    </Field>
  ),
}

export const Default: Story = {
  render: () => (
    <Field className="max-w-sm">
      <FieldLabel htmlFor="email">Email address</FieldLabel>
      <Input id="email" type="email" placeholder="you@example.com" />
      <FieldDescription>
        We will only use this to contact you about your account.
      </FieldDescription>
    </Field>
  ),
}

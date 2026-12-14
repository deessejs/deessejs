import type { Meta, StoryObj } from "@storybook/react-vite"
import { Input } from "@workspace/ui/components/input"
import { Field, FieldDescription, FieldLabel } from "@workspace/ui/components/field"
import {
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field-layout"

const meta = {
  title: "Components/Field Layout",
  component: FieldSet,
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean", description: "Disables form controls inside the fieldset." },
  },
} satisfies Meta<typeof FieldSet>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { disabled: false },
  render: (args) => (
    <FieldSet {...args} className="max-w-sm">
      <FieldLegend>Contact details</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="field-layout-email">Email</FieldLabel>
          <Input id="field-layout-email" type="email" />
          <FieldDescription>Used for account notifications.</FieldDescription>
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { Input } from "@workspace/ui/components/input"
import { DateOfBirthExample } from "./input-date-of-birth-example"
import { PhoneNumberExample } from "./input-phone-number-example"
import { WebsiteExample } from "./input-website-example"

const meta = {
  title: "Components/Input/Compositions",
  component: Input,
  tags: ["!autodocs"],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const PhoneNumber: Story = { render: () => <PhoneNumberExample /> }
export const DateOfBirth: Story = { render: () => <DateOfBirthExample /> }
export const Website: Story = { render: () => <WebsiteExample /> }

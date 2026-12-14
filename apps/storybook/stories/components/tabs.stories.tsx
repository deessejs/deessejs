import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

const meta = {
  title: "Components/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  argTypes: {
    value: {
      control: "inline-radio",
      options: ["account", "password"],
      description: "Selected tab.",
    },
    onValueChange: { control: false },
  },
} satisfies Meta<typeof Tabs>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { value: "account" },
  render: function Render(args) {
    const [{ value }, updateArgs] = useArgs<{ value: string }>()
    return (
      <Tabs
        {...args}
        value={value}
        onValueChange={(nextValue) => updateArgs({ value: nextValue })}
        className="w-full max-w-md"
      >
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent value="account" className="rounded-md border p-4 text-sm">
          Manage your account details.
        </TabsContent>
        <TabsContent value="password" className="rounded-md border p-4 text-sm">
          Update your password.
        </TabsContent>
      </Tabs>
    )
  },
}

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="account" className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
      </TabsList>
      <TabsContent value="account" className="rounded-md border p-4 text-sm">
        Manage your account details.
      </TabsContent>
      <TabsContent value="password" className="rounded-md border p-4 text-sm">
        Update your password.
      </TabsContent>
    </Tabs>
  ),
}

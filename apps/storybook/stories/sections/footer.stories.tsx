import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppFooter } from "@/components/footers/app-footer"
import { NewsletterSignup } from "@/components/footers/newsletter-signup"

const meta = {
  title: "Sections/Footer",
  component: AppFooter,
  tags: ["autodocs"],
  args: {
    newsletter: <NewsletterSignup demo onSubscribe={demoSubscribe} />,
  },
} satisfies Meta<typeof AppFooter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

// Storybook has no API. The demo mode of NewsletterSignup never calls this callback and
// its status text says nothing was sent. The required prop is satisfied locally, without a request.
async function demoSubscribe() {
  return { ok: true }
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { AppFooter } from "@/components/footers/app-footer"
import { NewsletterSignup } from "@/components/footers/newsletter-signup"

const meta = {
  title: "Sections/Footer",
  component: AppFooter,
  tags: ["autodocs"],
} satisfies Meta<typeof AppFooter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <AppFooter
      newsletter={<NewsletterSignup onSubscribe={demoSubscribe} />}
    />
  ),
}

// Storybook has no API. The fake resolves locally and never performs a request.
async function demoSubscribe() {
  return { ok: true }
}

import { useState, type ComponentProps } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { SiteHeader } from "@/components/headers/site-header"
import { UserMenuAuthenticated } from "@/components/headers/user-menu-authenticated"
import { Button } from "@workspace/ui/components/button"

const demoAvatarUrl = new URL("../assets/avatars/mira.svg", import.meta.url).href

type HeaderStoryArgs = { loggedIn: boolean }

const meta = {
  title: "Sections/Header",
  tags: ["autodocs"],
  args: {
    loggedIn: false,
  },
  argTypes: {
    loggedIn: {
      control: "boolean",
      name: "Logged in",
      description: "Show the production header with a signed-in demo account.",
    },
  },
  render: ({ loggedIn }) => <HeaderPreview loggedIn={loggedIn} />,
} satisfies Meta<HeaderStoryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

function HeaderPreview({ loggedIn }: Pick<HeaderStoryArgs, "loggedIn">) {
  const signedOutDesktop = (
    <div className="flex items-center gap-1.5">
      <Button asChild variant="outline">
        <StoryLink href="/login">Log in</StoryLink>
      </Button>
      <Button asChild>
        <StoryLink href="/signup">Get started</StoryLink>
      </Button>
    </div>
  )
  const signedOutMobile = (
    <div className="mt-auto flex flex-col gap-2">
      <Button asChild variant="outline" className="w-full">
        <StoryLink href="/login">Log in</StoryLink>
      </Button>
      <Button asChild className="w-full">
        <StoryLink href="/signup">Get started</StoryLink>
      </Button>
    </div>
  )

  return (
    <SiteHeader
      rightSlot={
        loggedIn ? <DemoAccountMenu variant="desktop" /> : signedOutDesktop
      }
      mobileMenuSlot={
        loggedIn ? <DemoAccountMenu variant="mobile" /> : signedOutMobile
      }
    />
  )
}

function StoryLink(props: ComponentProps<"a">) {
  return <a {...props} />
}

function DemoAccountMenu({ variant }: { variant: "desktop" | "mobile" }) {
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  return (
    <UserMenuAuthenticated
      variant={variant}
      name="Mira Chen"
      email="mira.chen@example.com"
      avatarUrl={demoAvatarUrl}
      initials="MC"
      dashboardHref="/home"
      logoutDialogOpen={logoutDialogOpen}
      setLogoutDialogOpen={setLogoutDialogOpen}
      loggingOut={false}
      handleLogout={() => setLogoutDialogOpen(false)}
    />
  )
}

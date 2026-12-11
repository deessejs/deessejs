import type { Meta, StoryObj } from "@storybook/react-vite"
import { useEffect, useRef, useState, type SVGProps } from "react"
import { Button } from "@workspace/ui/components/button"

const meta = {
  title: "Components/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "destructive", "link"],
      description: "Visual treatment of the button.",
    },
    size: {
      control: "select",
      options: [
        "xs",
        "sm",
        "default",
        "lg",
        "icon",
        "icon-xs",
        "icon-sm",
        "icon-lg",
      ],
      description: "Button dimensions and padding.",
    },
    disabled: { control: "boolean", description: "Prevents interaction." },
    children: { control: "text", name: "Label", description: "Visible button text." },
  },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: {
    variant: "default",
    size: "default",
    disabled: false,
    children: "Save changes",
  },
  render: (args) => {
    const iconOnly =
      args.size === "icon" ||
      args.size === "icon-xs" ||
      args.size === "icon-sm" ||
      args.size === "icon-lg"

    return (
      <Button {...args} aria-label={iconOnly ? "Add item" : undefined}>
        {iconOnly ? "+" : args.children}
      </Button>
    )
  },
}

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {(
        [
          "default",
          "secondary",
          "outline",
          "ghost",
          "destructive",
          "link",
        ] as const
      ).map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
}
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Add">
        +
      </Button>
    </div>
  ),
}

export const IconOnly: Story = {
  render: () => (
    <Button size="icon" variant="outline" aria-label="Download file">
      <DownloadIcon />
    </Button>
  ),
}

export const IconPlacement: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button>
        <DownloadIcon data-icon="inline-start" />
        Download
      </Button>
      <Button variant="outline">
        Continue
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </div>
  ),
}

export const Loading: Story = {
  render: () => <LoadingButtonExample />,
}

function LoadingButtonExample() {
  const [isLoading, setIsLoading] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current)
      }
    },
    []
  )

  function handleClick() {
    if (timeoutRef.current !== null) return

    setIsLoading(true)
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null
      setIsLoading(false)
    }, 1600)
  }

  return (
    <Button
      className="w-36"
      onClick={handleClick}
      disabled={isLoading}
      aria-busy={isLoading}
    >
      {isLoading && <SpinnerIcon />}
      Save changes
    </Button>
  )
}

function DownloadIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
    </svg>
  )
}

function ArrowRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  )
}

function SpinnerIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="size-4 motion-safe:animate-spin motion-reduce:animate-none"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

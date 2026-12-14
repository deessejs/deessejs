import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@workspace/ui/components/code-block"

const meta = {
  title: "Components/CodeBlock",
  component: CodeBlock,
  tags: ["!autodocs"],
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["default", "destructive"],
      description: "Code block visual treatment.",
    },
    size: {
      control: "inline-radio",
      options: ["default", "sm"],
      description: "Code block density.",
    },
  },
} satisfies Meta<typeof CodeBlock>

export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {
  args: { variant: "default", size: "default" },
  render: (args) => (
    <CodeBlock {...args} className="max-w-2xl">
      <CodeBlockHeader><CodeBlockTitle>example.ts</CodeBlockTitle></CodeBlockHeader>
      <CodeBlockContent>{"const message = 'Hello, world!'"}</CodeBlockContent>
    </CodeBlock>
  ),
}

const source = `import { useState } from "react"
import { Button } from "@workspace/ui/components/button"

type SaveButtonProps = {
  onSave: () => Promise<void>
}

export function SaveButton({ onSave }: SaveButtonProps) {
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    try {
      await onSave()
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Button onClick={() => void handleSave()} disabled={isSaving}>
      {isSaving ? "Saving…" : "Save changes"}
    </Button>
  )
}`

export const WithTitleAndCopy: Story = {
  globals: { mode: "dark" },
  render: () => (
    <CodeBlock className="max-w-2xl">
      <CodeBlockHeader>
        <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={source} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers>{source}</CodeBlockContent>
    </CodeBlock>
  ),
}

export const Terminal: Story = {
  render: () => {
    const output = "> pnpm test\n✓ button.test.tsx (8 tests)\nTests  8 passed (8)"

    return (
      <CodeBlock className="max-w-2xl" size="sm">
        <CodeBlockHeader>
          <CodeBlockTitle>Test output</CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton value={output} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent>{output}</CodeBlockContent>
      </CodeBlock>
    )
  },
}

export const Destructive: Story = {
  render: () => (
    <CodeBlock className="max-w-2xl" variant="destructive">
      <CodeBlockHeader>
        <CodeBlockTitle>Failed command</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent>{"> pnpm test\nTests  1 failed (8)"}</CodeBlockContent>
    </CodeBlock>
  ),
}

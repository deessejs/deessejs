"use client"

import { useHighlightedCode } from "@workspace/ui/hooks/use-highlighted-code"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@workspace/ui/components/code-block"

const componentExample = `import { Button } from "@workspace/ui/components/button"

export function SaveButton() {
  return <Button>Save changes</Button>
}`

const terminalOutput = `> pnpm test
✓ button.test.tsx (8 tests)
✓ select.test.tsx (5 tests)
Tests  13 passed (13)`

const installCommand =
  "pnpm dlx shadcn@latest add code-block --preset radix-nova --workspace packages/ui"

function CodeExample({
  title,
  code,
  wrap = false,
  language = "bash",
}: {
  title: string
  code: string
  wrap?: boolean
  language?: string
}) {
  const lines = useHighlightedCode(code, language)
  const sourceLines = code.split("\n")

  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers wrap={wrap}>
        {sourceLines.map((sourceLine, index) => (
          <CodeBlockLine key={sourceLine}>
            {lines[index] ?? sourceLine}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}

export function CodeBlockSpecimen() {
  const highlightedLines = useHighlightedCode(componentExample, "tsx")
  const sourceLines = componentExample.split("\n")

  return (
    <div className="min-w-0 space-y-8">
      <section aria-labelledby="code-block-highlighted" className="space-y-3">
        <div>
          <h2 id="code-block-highlighted" className="text-heading-20">
            Code with title, copy, line numbers, and highlighting
          </h2>
          <p className="mt-1 text-copy-14 text-muted-foreground">
            The code area is keyboard-focusable. Focus it before scrolling long
            examples.
          </p>
        </div>
        <CodeBlock>
          <CodeBlockHeader>
            <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={componentExample} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent lineNumbers>
            {sourceLines.map((sourceLine, index) => (
              <CodeBlockLine key={sourceLine}>
                {highlightedLines[index] ?? sourceLine}
              </CodeBlockLine>
            ))}
          </CodeBlockContent>
        </CodeBlock>
      </section>

      <section aria-labelledby="code-block-terminal" className="space-y-3">
        <h2 id="code-block-terminal" className="text-heading-20">
          Compact terminal output
        </h2>
        <CodeBlock variant="destructive" size="sm">
          <CodeBlockHeader>
            <CodeBlockTitle>Test output</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={terminalOutput} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent>{terminalOutput}</CodeBlockContent>
        </CodeBlock>
      </section>

      <section aria-labelledby="code-block-long-lines" className="space-y-3">
        <div>
          <h2 id="code-block-long-lines" className="text-heading-20">
            Long lines
          </h2>
          <p className="mt-1 text-copy-14 text-muted-foreground">
            Keep the default horizontal scroll for commands, or wrap source text
            when reading it matters more than preserving its line shape.
          </p>
        </div>
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          <CodeExample title="Install command · scroll" code={installCommand} />
          <CodeExample
            title="Install command · wrap"
            code={installCommand}
            wrap
          />
        </div>
      </section>
    </div>
  )
}

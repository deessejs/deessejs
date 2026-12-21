import { CodeBlockLine } from "@workspace/ui/components/code-block/line"

export function getNumberedLines(children: string) {
  const occurrences = new Map<string, number>()

  return children
    .replace(/\n$/, "")
    .split("\n")
    .map((line) => {
      const occurrence = occurrences.get(line) ?? 0
      occurrences.set(line, occurrence + 1)

      return <CodeBlockLine key={`${line}-${occurrence}`}>{line}</CodeBlockLine>
    })
}

"use client"

import { Textarea } from "@workspace/ui/components/textarea"

const TOKEN = /(\/\/[^\n]*|\b(?:export|function|return|const|let|import|from|type|interface|default)\b|<\/?[A-Za-z][A-Za-z0-9-]*|\bclassName\b|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+\b)/g

function highlightedSource(source: string) {
  const parts: Array<{ value: string; kind: string; start: number }> = []
  let offset = 0
  for (const match of source.matchAll(TOKEN)) {
    const index = match.index ?? 0
    if (index > offset) parts.push({ value: source.slice(offset, index), kind: "plain", start: offset })
    const value = match[0]
    const kind = value.startsWith("//")
      ? "comment"
      : value.startsWith("<")
        ? "tag"
        : value.startsWith('"') || value.startsWith("'")
          ? "string"
          : /^(export|function|return|const|let|import|from|type|interface|default)$/.test(value)
            ? "keyword"
            : "number"
    parts.push({ value, kind, start: index })
    offset = index + value.length
  }
  if (offset < source.length) parts.push({ value: source.slice(offset), kind: "plain", start: offset })
  return parts
}

export function SourceCodeEditor({ source, onChange }: { source: string; onChange: (source: string) => void }) {
  const parts = highlightedSource(source)
  return (
    <div className="relative h-[28rem] overflow-hidden rounded-md border bg-zinc-950 text-xs leading-5 text-zinc-100">
      <pre aria-hidden className="pointer-events-none absolute inset-0 m-0 overflow-auto p-4 font-mono"><code>{parts.map((part) => <span className={part.kind === "comment" ? "text-zinc-500" : part.kind === "tag" ? "text-sky-300" : part.kind === "string" ? "text-emerald-300" : part.kind === "keyword" ? "text-violet-300" : part.kind === "number" ? "text-amber-300" : undefined} key={`${part.kind}:${part.value}:${part.start}`}>{part.value}</span>)}{"\n"}</code></pre>
      <Textarea
        aria-label="TypeScript source editor"
        spellCheck={false}
        wrap="off"
        className="absolute inset-0 h-full resize-none overflow-auto border-0 bg-transparent p-4 font-mono text-xs leading-5 text-transparent caret-white selection:bg-sky-500/30 focus-visible:ring-0"
        value={source}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          const overlay = event.currentTarget.previousElementSibling
          if (overlay instanceof HTMLElement) {
            overlay.scrollTop = event.currentTarget.scrollTop
            overlay.scrollLeft = event.currentTarget.scrollLeft
          }
        }}
      />
    </div>
  )
}

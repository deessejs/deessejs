"use client"

import { Textarea } from "@workspace/ui/components/textarea"

type Token = { value: string; kind: string; start: number }
const KEYWORDS = new Set(["export", "function", "return", "const", "let", "import", "from", "type", "interface", "default"])
const TOKEN_CLASSES: Record<string, string> = {
  comment: "text-zinc-500",
  tag: "text-sky-300",
  string: "text-emerald-300",
  keyword: "text-violet-300",
  number: "text-amber-300",
}

function isWord(char: string | undefined) {
  return char !== undefined && /[A-Za-z0-9_$]/.test(char)
}

type ScanResult = { value: string; kind: string } | null
function commentToken(source: string, start: number): ScanResult {
  if (!source.startsWith("//", start)) return null
  const end = source.indexOf("\n", start)
  return { value: source.slice(start, end < 0 ? source.length : end), kind: "comment" }
}

function stringToken(source: string, start: number): ScanResult {
  const char = source[start]
  if (char !== "'" && char !== '"' && char !== "`") return null
  let end = start + 1
  while (end < source.length && source[end] !== char && source[end - 1] !== "\\" && source[end] !== "\n") end += 1
  return { value: source.slice(start, Math.min(end + 1, source.length)), kind: "string" }
}

function tagToken(source: string, start: number): ScanResult {
  if (source[start] !== "<" || (source[start + 1] !== "/" && !/[A-Za-z]/.test(source[start + 1] ?? ""))) return null
  let end = start + 1
  while (end < source.length && /[A-Za-z0-9/-]/.test(source[end] ?? "")) end += 1
  return { value: source.slice(start, end), kind: "tag" }
}

function wordToken(source: string, start: number): ScanResult {
  if (!/[A-Za-z_$]/.test(source[start] ?? "")) return null
  let end = start + 1
  while (isWord(source[end])) end += 1
  const value = source.slice(start, end)
  return { value, kind: KEYWORDS.has(value) ? "keyword" : "plain" }
}

function numberToken(source: string, start: number): ScanResult {
  if (!/[0-9]/.test(source[start] ?? "")) return null
  let end = start + 1
  while (/[0-9.]/.test(source[end] ?? "")) end += 1
  return { value: source.slice(start, end), kind: "number" }
}

const scanners = [commentToken, stringToken, tagToken, wordToken, numberToken]
function tokenAt(source: string, start: number): ScanResult {
  return scanners.map((scan) => scan(source, start)).find((token) => token !== null) ?? null
}

function highlightedSource(source: string): Token[] {
  const parts: Token[] = []
  let start = 0
  while (start < source.length) {
    const token = tokenAt(source, start)
    if (!token) {
      const value = source[start] ?? ""
      parts.push({ value, kind: "plain", start })
      start += 1
    } else {
      parts.push({ ...token, start })
      start += token.value.length
    }
  }
  return parts
}

export function SourceCodeEditor({ source, onChange }: { source: string; onChange: (source: string) => void }) {
  const parts = highlightedSource(source)
  return (
    <div className="relative h-[28rem] min-w-0 overflow-hidden rounded-md border bg-zinc-950 text-xs leading-5 text-zinc-100">
      <pre aria-hidden className="pointer-events-none absolute inset-0 m-0 overflow-auto p-4 font-mono"><code>{parts.map((part) => <span className={TOKEN_CLASSES[part.kind]} key={`${part.kind}:${part.value}:${part.start}`}>{part.value}</span>)}{"\n"}</code></pre>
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

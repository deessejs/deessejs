"use client"

import { useState } from "react"
import { Bell, Check, CircleAlert, Plus, Search, X } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"
import { useDebouncedValue } from "@/hooks/catalog/use-debounced-value"

export function SearchPreview() {
  const [query, setQuery] = useState("")
  const debounced = useDebouncedValue(query, 250)
  return (
    <div className="flex w-full max-w-sm flex-col gap-1">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          placeholder="Search components…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pr-8 pl-8"
        />
        {query ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </Button>
        ) : null}
      </div>
      <p className="text-copy-13 text-muted-foreground">
        Debounced: <span className="font-mono">{debounced || "-"}</span>
      </p>
    </div>
  )
}

const OTP_CELL_KEYS = [
  "digit-one",
  "digit-two",
  "digit-three",
  "digit-four",
  "digit-five",
  "digit-six",
]

export function OtpPreview() {
  const CELLS = OTP_CELL_KEYS.length
  // useRef<Array<HTMLInputElement | null>>([]) infers as
  // RefObject<Array<HTMLInputElement | null>> in TS 6, which
  // does not allow numeric index access on .current. Cast
  // through unknown to a plain mutable array so we can do
  // refs.current[i] = el in the ref callback below.
  const refs: {
    current: (HTMLInputElement | null)[]
    [k: number]: HTMLInputElement | null
  } = { current: [] }
  const [values, setValues] = useState<string[]>(() =>
    Array.from({ length: CELLS }, () => "")
  )

  const focusNext = (i: number) => {
    const next = refs[i + 1]
    if (next) next.focus()
  }

  return (
    <div className="flex gap-2">
      {OTP_CELL_KEYS.map((cellKey, i) => (
        <Input
          key={cellKey}
          ref={(el: HTMLInputElement | null) => {
            refs[i] = el
            return undefined
          }}
          inputMode="numeric"
          maxLength={1}
          aria-label={`Digit ${i + 1} of ${CELLS}`}
          className="h-12 w-12 text-center text-xl"
          value={values[i] ?? ""}
          onChange={(e) => {
            const next = values.slice()
            next[i] = e.target.value
            setValues(next)
            if (e.target.value) focusNext(i)
          }}
          onPaste={(e) => {
            const data = e.clipboardData
              .getData("text")
              .replace(/\D/g, "")
              .slice(0, CELLS)
            const next = values.slice()
            for (let j = 0; j < CELLS; j++) {
              const ch: string = data.charAt(j) || ""
              next[j] = ch
              const input = refs.current[j]
              if (input) input.value = ch
            }
            setValues(next)
            const lastInput = refs.current[Math.min(data.length, CELLS) - 1]
            if (lastInput) lastInput.focus()
          }}
        />
      ))}
    </div>
  )
}

export function TagsPreview() {
  const [tags, setTags] = useState(["react", "next", "shadcn"])
  const [draft, setDraft] = useState("")

  const addTag = () => {
    const next = draft.trim().toLowerCase()
    if (next && !tags.includes(next)) setTags([...tags, next])
    setDraft("")
  }

  return (
    <div className={cn("flex max-w-sm flex-wrap items-center gap-2")}>
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary">
          {tag}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Remove ${tag}`}
            onClick={() => setTags(tags.filter((t) => t !== tag))}
            className="ml-1"
          >
            <X className="size-3" aria-hidden />
          </Button>
        </Badge>
      ))}
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            addTag()
          } else if (e.key === "Backspace" && !draft && tags.length) {
            setTags(tags.slice(0, -1))
          }
        }}
        onBlur={addTag}
        placeholder="Add tag…"
        className="w-32"
      />
    </div>
  )
}

"use client"

import * as m from "motion/react-m"
import { TerminalSquare } from "lucide-react"

export function TerminalPane({
  terminalLines,
}: {
  terminalLines: readonly [string, ReadonlyArray<string>, string]
}) {
  const [firstCommand, outputLines, secondCommand] = terminalLines
  return (
    <div className="flex flex-col gap-2 border-t border-border p-4">
      <p className="flex items-center gap-1.5 text-label-13 tracking-wider text-muted-foreground uppercase">
        <TerminalSquare aria-hidden className="size-3" />
        Terminal
      </p>
      <div className="flex flex-col gap-1 overflow-hidden font-mono text-label-13 leading-relaxed text-foreground">
        <TypedLine text={firstCommand} delay={0} duration={0.6} />
        {outputLines.map((line, i) => (
          <m.div
            key={line}
            initial={{ opacity: 0, x: -2 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{
              duration: 0.25,
              delay: 0.7 + i * 0.15,
              ease: "easeOut" as const,
            }}
            className="text-muted-foreground"
          >
            {line}
          </m.div>
        ))}

        {/* Command 2 : passed by the caller. `init` does not start
            the server; whatever the caller types here is a SEPARATE
            command. */}
        <TypedLine text={secondCommand} delay={2.6} duration={0.5} />
      </div>
    </div>
  )
}

/**
 * Typewriter line that reveals `text` over `duration` seconds.
 * Avoids the N-mount cost of per-character motion spans (used in
 * DbTerminalMockup): we animate the whole text element's clip-path
 * from `inset(0 100% 0 0)` to `inset(0 0% 0 0)`, which gives the
 * same visual effect with one DOM node per line.
 */
function TypedLine({
  text,
  delay,
  duration,
}: {
  text: string
  delay: number
  duration: number
}) {
  return (
    <m.div
      initial={{ clipPath: "inset(0 100% 0 0)", opacity: 1 }}
      whileInView={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{
        duration,
        delay,
        ease: "linear" as const,
      }}
    >
      {text}
    </m.div>
  )
}

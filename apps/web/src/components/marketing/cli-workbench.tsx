"use client"

import { LazyMotion, domAnimation, useReducedMotion } from "motion/react"
import { ExplorerPane } from "@/components/marketing/cli-workbench-explorer"
import { EditorPane } from "@/components/marketing/cli-workbench-editor"
import { TerminalPane } from "@/components/marketing/cli-workbench-terminal"
import { StaticWorkbench } from "@/components/marketing/cli-workbench-static"

import {
  DEFAULT_DEV_OUTPUT_LINE,
  DEFAULT_INIT_OUTPUT_LINES,
  type EditorTabId,
} from "@/lib/marketing/cli-workbench-data"

/**
 * CLI workbench. IDE-style transformation panel shown on the
 * marketing homepage (Section 7, CliInAction).
 *
 * Three panes inside a single shared-border frame, mirroring the
 * layout of a code editor:
 *   • Explorer  (top-left)  : file tree that fills as `init`
 *                            clones the template.
 *   • Editor    (top-right) : tabbed view (package.json /
 *                            AGENTS.md). The active tab reveals
 *                            its snippet on entry.
 *   • Terminal  (bottom)    : shows the canonical `deessejs init`
 *                            command, then its real output, then
 *                            `pnpm dev` (a separate command;
 *                            `init` does NOT start the server).
 *
 * Choreography (plays once on viewport entry, ~4s total):
 *   t=0.0s   terminal prompt + command 1 starts typing
 *   t=0.6s   init output lines fade in
 *   t=1.4s   explorer nodes stagger in
 *   t=2.4s   editor (default tab) reveals (clip-path top→bottom)
 *   t=2.6s   command 2 (`pnpm dev`) starts typing
 *   t=3.2s   dev output line appears
 *
 * Editor tabs are interactive after the reveal. Clicking a tab
 * swaps the snippet in place. No animation between tabs (the
 * reveal animation already plays once on viewport entry; toggling
 * tabs is a discrete user action).
 *
 * `useReducedMotion` short-circuits to a static variant. Same
 * layout, same tabs, same content, all visible immediately.
 *
 * Source-of-truth: `apps/cli/src/commands/init.ts` (clone,
 * detect PM, install). The template layout is a curated list in
 * `cli-workbench-data.ts`; update both in lockstep.
 */
export function CliWorkbench({
  editorHtml,
  terminalLines,
}: {
  /** Pre-highlighted Shiki HTML per editor tab id. */
  editorHtml: Record<EditorTabId, string>
  /**
   * Optional override for the Terminal pane content. Provide three
   * strings: the first command (typed out), the output lines
   * (faded in one by one), and the second command (typed out). When
   * omitted, falls back to a default that mirrors the real
   * `deessejs init saas-starter` flow.
   */
  terminalLines?: readonly [string, ReadonlyArray<string>, string]
}) {
  const reduceMotion = useReducedMotion()
  const lines = terminalLines ?? [
    "$ deessejs init saas-starter",
    DEFAULT_INIT_OUTPUT_LINES,
    DEFAULT_DEV_OUTPUT_LINE,
  ]

  if (reduceMotion) {
    return <StaticWorkbench editorHtml={editorHtml} terminalLines={lines} />
  }

  return (
    <LazyMotion features={domAnimation}>
      <AnimatedWorkbench editorHtml={editorHtml} terminalLines={lines} />
    </LazyMotion>
  )
}

// ----------------------------------------------------------------------
// Animated variant
// ----------------------------------------------------------------------

function AnimatedWorkbench({
  editorHtml,
  terminalLines,
}: {
  editorHtml: Record<EditorTabId, string>
  terminalLines: readonly [string, ReadonlyArray<string>, string]
}) {
  return (
    <div
      role="img"
      aria-label="IDE workbench: a file tree fills as the CLI clones the saas-starter template, then pnpm dev starts the dev server."
      className="flex h-full flex-col overflow-hidden border border-border bg-background"
    >
      <div className="grid flex-1 grid-cols-[minmax(0,3fr)_minmax(0,9fr)] divide-x divide-border">
        <ExplorerPane />
        <EditorPane editorHtml={editorHtml} />
      </div>

      <TerminalPane terminalLines={terminalLines} />
    </div>
  )
}

// ----------------------------------------------------------------------
// Static variant (prefers-reduced-motion)
// ----------------------------------------------------------------------

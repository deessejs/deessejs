"use client"

import { useState } from "react"
import { useReducedMotion } from "motion/react"
import { useCyclingDemo } from "@/hooks/marketing/use-cycling-demo"

/**
 * Scenario-driven demo for the CodingAgents homepage section.
 *
 * The chat on the left and the accordion stack on the right are
 * driven by a single `activeIndex`. On each scenario change the
 * chat renders the entire conversation at once (no per-message
 * typing chain) and the accordion stack swaps which rectangle is
 * "active" - the active rectangle's progress fill grows from 0 to
 * 100% over `CYCLE_MS`, then the index advances and the next
 * conversation takes over. The cycle loops 1 -> 2 -> 3 -> 1 ...
 * continuously, so a finished rectangle's bar returns to empty
 * while it waits for its next pass.
 *
 * Three design choices vs. the previous iteration:
 *
 * 1. CLI turns render as their own card, not as Message + Bubble.
 *    Same chrome as the rest of the section (border + bg-background)
 *    but a distinct visual treatment: a small "CLI . Command"
 *    header, the command in monospace, and the output lines below
 *    with checkmarks. The user + agent turns keep the shadcn
 *    Message + Bubble primitives.
 * 2. No per-message stagger. The whole conversation swaps in one
 *    AnimatePresence transition, so the chat reads as one cohesive
 *    script rather than three messages racing each other to type.
 * 3. The right column is a stack of scenario rectangles (gap-3)
 *    with a fill bar that grows over the cycle. The eyebrow + h2
 *    + lead sit above the stack; the stack itself is the
 *    "legend" the review asked for.
 *
 * `useReducedMotion()` short-circuits the auto-cycle; the first
 * scenario renders in full and the rectangles stop filling. The
 * AnimatePresence wrapper still swaps if the user clicks another
 * rectangle - accessibility is preserved without the timer.
 */

import { CYCLE_MS, SCENARIOS, type Scenario } from "./coding-agents-demo-data.js"
import { CodingAgentChat } from "./coding-agent-chat.js"
import { CodingAgentScenarioList } from "./coding-agent-scenario-list.js"

export function CodingAgentsDemo() {
  const reduceMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [progress, setProgress] = useState(0)

  useCyclingDemo(
    activeIndex,
    Boolean(reduceMotion),
    CYCLE_MS,
    SCENARIOS.length,
    setActiveIndex,
    setProgress
  )

  const scenario = SCENARIOS[activeIndex] ?? SCENARIOS.at(0)
  if (!scenario) return null

  function selectScenario(index: number) {
    setActiveIndex(index)
    setProgress(0)
  }

  return (
    <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <CodingAgentChat scenario={scenario} reduceMotion={Boolean(reduceMotion)} />

      <CodingAgentScenarioList
        scenarios={SCENARIOS}
        activeIndex={activeIndex}
        progress={progress}
        onSelect={selectScenario}
      />
    </div>
  )
}

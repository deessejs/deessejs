"use client"

import { useState } from "react"
import { useReducedMotion } from "motion/react"
import { useCyclingDemo } from "@/hooks/marketing/use-cycling-demo"
import { CodingAgentChat } from "@/components/marketing/coding-agent-chat"
import { CodingAgentScenarioList } from "@/components/marketing/coding-agent-scenario-list"
import { CYCLE_MS, SCENARIOS } from "@/components/marketing/coding-agents-demo-data"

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

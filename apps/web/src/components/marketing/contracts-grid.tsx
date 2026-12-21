"use client"

import {
  Boxes,
  CircleDollarSign,
  Database,
  GitBranch,
  Layers,
  LineChart,
  Zap,
} from "lucide-react"
import * as motion from "motion/react-client"

import { ContractCard } from "@/components/marketing/contract-card"
import type { Contract } from "@/components/marketing/contract-types"

const ICON_MAP = {
  auth: Zap,
  database: Database,
  billing: CircleDollarSign,
  jobs: GitBranch,
  storage: Boxes,
  observability: LineChart,
  cache: Layers,
} as const

const BENTO_SPAN: Record<
  Contract["title"],
  { col: string; rowStart: string; rowSpan?: string }
> = {
  Database: {
    col: "lg:col-span-6",
    rowSpan: "lg:row-span-2",
    rowStart: "lg:row-start-1",
  },
  Auth: { col: "lg:col-span-3", rowStart: "lg:row-start-1" },
  Storage: { col: "lg:col-span-6", rowStart: "lg:row-start-4" },
  Billing: { col: "lg:col-span-12", rowStart: "lg:row-start-3" },
  Jobs: { col: "lg:col-span-3", rowStart: "lg:row-start-1" },
  Observability: { col: "lg:col-span-6", rowStart: "lg:row-start-2" },
  Cache: { col: "lg:col-span-6", rowStart: "lg:row-start-4" },
}

const containerVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
}

export function ContractsGrid({
  contracts,
}: {
  contracts: ReadonlyArray<Contract>
}) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:auto-rows-min lg:grid-cols-12 lg:grid-rows-4"
    >
      {contracts.map((contract) => (
        <ContractCard
          key={contract.title}
          contract={contract}
          Icon={ICON_MAP[contract.icon]}
          span={BENTO_SPAN[contract.title] ?? {
            col: "lg:col-span-3",
            rowStart: "lg:row-start-1",
          }}
        />
      ))}
    </motion.div>
  )
}

export type { Contract, Provider } from "@/components/marketing/contract-types"

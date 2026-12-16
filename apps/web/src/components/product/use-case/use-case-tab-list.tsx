"use client"

import Link from "next/link"
import {
  Activity,
  ArrowRight,
  Bell,
  BellRing,
  Boxes,
  CreditCard,
  Database,
  FileCode,
  GitBranch,
  KeyRound,
  Layers,
  LineChart,
  Lock,
  Mail,
  MessageSquare,
  Package,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  Workflow,
  type LucideIcon,
} from "lucide-react"

import { TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

import type { UseCaseTab } from "@/components/product/use-case/use-case-tabs"

const ICON_REGISTRY: Record<string, LucideIcon> = {
  Activity,
  Bell,
  BellRing,
  Boxes,
  CreditCard,
  Database,
  FileCode,
  GitBranch,
  KeyRound,
  Layers,
  LineChart,
  Lock,
  Mail,
  MessageSquare,
  Package,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Wrench,
}

export function UseCaseTabList({
  pillars,
  reverse,
}: {
  pillars: ReadonlyArray<UseCaseTab>
  reverse: boolean
}) {
  return (
    <TabsList
      aria-label="Pillars"
      className={cn(
        "flex h-auto w-full flex-col divide-y divide-border rounded-none! border-b border-border bg-transparent p-0",
        reverse
          ? "lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:border-l"
          : "lg:col-start-1 lg:row-start-1 lg:border-r lg:border-b-0",
      )}
    >
      {pillars.map((tab) => {
        const Icon = ICON_REGISTRY[tab.iconName]
        return (
          <TabsTrigger
            key={tab.slug}
            value={tab.slug}
            className={cn(
              "group flex h-auto w-full flex-col items-start gap-2 rounded-none border-0 bg-transparent p-6 text-left shadow-none",
              "text-foreground/60 hover:bg-accent/40 hover:text-foreground",
              "data-[state=active]:bg-accent/40 data-[state=active]:text-foreground",
              "[&:after]:hidden",
            )}
          >
            <div className="flex w-full items-center gap-2">
              {Icon ? (
                <Icon className="size-4 shrink-0 text-foreground" aria-hidden />
              ) : null}
              <h3 className="!m-0 truncate text-heading-20 tracking-tight">
                {tab.title}
              </h3>
            </div>
            <p className="!m-0 text-copy-14 leading-6 text-balance text-muted-foreground">
              {tab.description}
            </p>
            <Link
              href={`#pillar-${tab.slug}`}
              className="inline-flex items-center gap-1 pt-1 text-label-13 text-foreground underline-offset-4 hover:underline"
              onClick={(event) => event.stopPropagation()}
            >
              Read the pillar
              <ArrowRight className="size-3" aria-hidden />
            </Link>
          </TabsTrigger>
        )
      })}
    </TabsList>
  )
}

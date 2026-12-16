"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, type LucideIcon } from "lucide-react"
import * as motion from "motion/react-client"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { MockupPlaceholder } from "@/components/marketing/mockup-placeholder"
import type { Contract } from "@/components/marketing/contract-types"

type ContractCardProps = {
  contract: Contract
  Icon: LucideIcon
  span: { col: string; rowStart: string; rowSpan?: string }
}

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
  },
}

export function ContractCard({ contract, Icon, span }: ContractCardProps) {
  return (
    <motion.article
      variants={cardVariants}
      initial="rest"
      whileHover="hover"
      animate="rest"
      className={cn(
        "group relative flex flex-col gap-4 bg-background p-6",
        span.col,
        span.rowStart,
        span.rowSpan,
      )}
    >
      <Link
        href={`/templates?tags=["${contract.title.toLowerCase()}"]`}
        aria-label={`Browse all ${contract.title} templates`}
        className="absolute inset-0 z-0"
      />
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={`Open ${contract.title} templates in a new tab`}
        onClick={(event) => {
          event.stopPropagation()
          window.open(
            `/templates?tags=["${contract.title.toLowerCase()}"]`,
            "_blank",
            "noopener,noreferrer",
          )
        }}
        className="absolute top-3 right-3 z-20 flex size-9 cursor-pointer items-center justify-center rounded-md border border-border bg-background/80 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none"
      >
        <ArrowUpRight className="size-3.5" aria-hidden />
      </Button>
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md border border-border bg-muted/40">
            <Icon className="size-4 text-foreground" aria-hidden />
          </span>
          <h3 className="!m-0 text-heading-20 tracking-tight text-foreground">
            {contract.title}
          </h3>
        </div>
        <MockupPlaceholder />
        <p className="text-copy-14 leading-6 text-muted-foreground [&:not(:first-child)]:mt-0">
          {contract.description}
        </p>
        <ul className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4">
          {contract.providers.map((provider) => (
            <li
              key={provider.name}
              className="inline-flex items-center gap-1.5 text-label-12 text-muted-foreground"
            >
              {provider.logo.endsWith("-missing") ? null : (
                <Image
                  src={`/logos/${provider.logo}.svg`}
                  alt=""
                  width={12}
                  height={12}
                  className="size-3 shrink-0 dark:invert"
                  aria-hidden
                />
              )}
              {provider.name}
            </li>
          ))}
        </ul>
      </div>
    </motion.article>
  )
}

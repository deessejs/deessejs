"use client"

import * as m from "motion/react-m"
import { File, FilePlus, FolderOpen, FolderPlus, type LucideIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { SAAS_STARTER_FILES, type ExplorerNode } from "@/lib/marketing/cli-workbench-data"
import { PaneHeader } from "@/components/marketing/cli-workbench-pane-header"

function ExplorerActionButton({
  label,
  icon: Icon,
}: {
  label: string
  icon: LucideIcon
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={label}
      className="rounded-none! text-muted-foreground hover:bg-accent/40 hover:text-foreground"
    >
      <Icon aria-hidden className="size-3.5" />
    </Button>
  )
}

export function ExplorerPane() {
  const firstFile = SAAS_STARTER_FILES.at(0)
  if (!firstFile) return null

  return (
    <div className="flex flex-col">
      <PaneHeader
        title="Explorer"
        actions={
          <>
            <ExplorerActionButton label="New file" icon={FilePlus} />
            <ExplorerActionButton label="New folder" icon={FolderPlus} />
          </>
        }
      />
      <div className="flex-1 overflow-hidden p-4 pt-2">
        <ExplorerNodeView node={firstFile} depth={0} />
      </div>
    </div>
  )
}

function ExplorerNodeView({
  node,
  depth,
}: {
  node: ExplorerNode
  depth: number
}) {
  const baseDelay = 1.4 + depth * 0.1
  const leafStagger = 0.12
  const indexInLevel = depth === 0 ? 0 : Number(depth)

  const isFolder = Boolean(node.children?.length)
  const Icon = isFolder ? FolderOpen : File

  return (
    <m.div
      initial={{ opacity: 0, x: -4 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{
        duration: 0.25,
        delay: baseDelay + indexInLevel * leafStagger,
        ease: "easeOut" as const,
      }}
    >
      <div
        className="flex items-center gap-1.5 py-0.5 font-mono text-label-13 text-foreground"
        style={{ paddingLeft: `${depth * 12}px` }}
      >
        <Icon
          aria-hidden
          className={cn(
            "size-3 shrink-0",
            isFolder ? "text-foreground" : "text-muted-foreground"
          )}
        />
        <span>{node.name}</span>
      </div>
      {node.children?.map((child, i) => (
        <ExplorerNodeView key={child.name + i} node={child} depth={depth + 1} />
      ))}
    </m.div>
  )
}

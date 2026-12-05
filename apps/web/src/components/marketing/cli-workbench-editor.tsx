"use client"

import { useState } from "react"
import { File, X } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { EDITOR_TABS, type EditorTabId } from "@/lib/marketing/cli-workbench-data"

export function EditorPane({
  editorHtml,
}: {
  editorHtml: Record<EditorTabId, string>
}) {
  const firstTab = EDITOR_TABS.at(0)
  const [activeTab, setActiveTab] = useState<EditorTabId | undefined>(
    firstTab?.id
  )
  if (!activeTab) return null

  return (
    <div className="flex flex-col">
      <EditorTabs activeTab={activeTab} onTabChange={setActiveTab} />
      <div
        key={activeTab}
        className="flex-1 overflow-auto border-t-0 border-border bg-background p-3 [&_pre]:!bg-transparent [&_pre]:!p-0 [&_pre]:text-label-12 [&_pre]:leading-relaxed"
        dangerouslySetInnerHTML={{ __html: editorHtml[activeTab] }}
      />
    </div>
  )
}

function EditorTabs({
  activeTab,
  onTabChange,
}: {
  activeTab: EditorTabId
  onTabChange: (id: EditorTabId) => void
}) {
  return (
    <div
      role="tablist"
      aria-label="Editor file tabs"
      className="flex items-center gap-0 overflow-x-auto border-b border-border"
    >
      {EDITOR_TABS.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <Button
            key={tab.id}
            type="button"
            role="tab"
            variant="ghost"
            size="xs"
            aria-selected={isActive}
            aria-controls={`editor-panel-${tab.id}`}
            id={`editor-tab-${tab.id}`}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "group/tab h-auto rounded-none! border-r border-border px-4 py-2 font-mono text-label-12 hover:bg-accent/40",
              isActive
                ? "-mb-px border-b border-b-background bg-background text-foreground"
                : "text-muted-foreground"
            )}
          >
            <File aria-hidden className="size-3 shrink-0" />
            <span>{tab.label}</span>
            {isActive ? (
              <X
                aria-hidden
                className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/tab:opacity-100"
              />
            ) : null}
          </Button>
        )
      })}
    </div>
  )
}

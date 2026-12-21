"use client"

import { Button } from "@workspace/ui/components/button"
import { File, FilePlus, Folder, FolderOpen, FolderPlus, TerminalSquare } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { SAAS_STARTER_FILES, type EditorTabId, type ExplorerNode } from "@/lib/marketing/cli-workbench-data"
import { EditorPane } from "@/components/marketing/cli-workbench-editor"
import { PaneHeader } from "@/components/marketing/cli-workbench-pane-header"

export function StaticWorkbench({
  editorHtml,
  terminalLines,
}: {
  editorHtml: Record<EditorTabId, string>
  terminalLines: readonly [string, ReadonlyArray<string>, string]
}) {
  const [firstCommand, outputLines, secondCommand] = terminalLines
  const firstFile = SAAS_STARTER_FILES.at(0)
  if (!firstFile) return null
  return (
    <div
      role="img"
      aria-label="IDE workbench showing a populated saas-starter project: file tree, tabbed editor, terminal session where deessejs init and a follow-up command have run."
      className="flex h-full flex-col overflow-hidden border border-border bg-background"
    >
      <div className="grid flex-1 grid-cols-[minmax(0,3fr)_minmax(0,9fr)] divide-x divide-border">
        <div className="flex flex-col">
          <PaneHeader
            title="Explorer"
            actions={
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="New file"
                  className="rounded-none! text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                >
                  <FilePlus aria-hidden className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="New folder"
                  className="rounded-none! text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                >
                  <FolderPlus aria-hidden className="size-3.5" />
                </Button>
              </>
            }
          />
          <div className="flex-1 overflow-hidden p-4 pt-2">
            <StaticExplorer node={firstFile} depth={0} />
          </div>
        </div>
        <EditorPane editorHtml={editorHtml} />
      </div>
      <div className="flex flex-col gap-2 border-t border-border p-4">
        <p className="flex items-center gap-1.5 text-label-13 tracking-wider text-muted-foreground uppercase">
          <TerminalSquare aria-hidden className="size-3" />
          Terminal
        </p>
        <div className="flex flex-col gap-1 overflow-hidden font-mono text-label-13 leading-relaxed text-foreground">
          <div>{firstCommand}</div>
          {outputLines.map((line) => (
            <div key={line} className="text-muted-foreground">
              {line}
            </div>
          ))}
          <div>{secondCommand}</div>
        </div>
      </div>
    </div>
  )
}

function StaticExplorer({
  node,
  depth,
}: {
  node: ExplorerNode
  depth: number
}) {
  const isFolder = Boolean(node.children?.length)
  const Icon = isFolder ? FolderOpen : File
  return (
    <div>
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
        <StaticExplorer key={child.name + i} node={child} depth={depth + 1} />
      ))}
    </div>
  )
}

// `Folder` is imported but only FolderOpen is used; suppress the
// unused-import warning in case a future caller wants the closed
// folder state.
void Folder

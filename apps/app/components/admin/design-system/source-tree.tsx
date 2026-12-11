"use client"

import { Button } from "@workspace/ui/components/button"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"

type SourceFile = DesignSystemDraftInputV1["registryItem"]["files"][number]
type SourceTreeNode = { name: string; fileIndex?: number; children: SourceTreeNode[] }

export function buildSourceTree(files: SourceFile[]): SourceTreeNode[] {
  const root: SourceTreeNode = { name: "", children: [] }
  for (const [fileIndex, file] of files.entries()) {
    let children = root.children
    const segments = file.path.split("/")
    for (const [index, name] of segments.entries()) {
      let node = children.find((entry) => entry.name === name)
      if (!node) {
        node = { name, children: [] }
        children.push(node)
      }
      if (index === segments.length - 1) node.fileIndex = fileIndex
      children = node.children
    }
  }
  const sort = (nodes: SourceTreeNode[]) => {
    nodes.sort((a, b) => Number(a.fileIndex !== undefined) - Number(b.fileIndex !== undefined) || a.name.localeCompare(b.name))
    nodes.forEach((node) => sort(node.children))
  }
  sort(root.children)
  return root.children
}

export function SourceTree({
  nodes,
  files,
  activeFile,
  onSelectFile,
}: {
  nodes: SourceTreeNode[]
  files: SourceFile[]
  activeFile: number
  onSelectFile: (index: number) => void
}) {
  return <ul className="space-y-1">{nodes.map((node) => (
    <li key={node.name}>
      {node.fileIndex !== undefined ? (
        <Button type="button" aria-current={activeFile === node.fileIndex ? "true" : undefined} variant={activeFile === node.fileIndex ? "secondary" : "ghost"} size="sm" className="max-w-full justify-start overflow-hidden text-ellipsis" onClick={() => { if (node.fileIndex !== undefined) onSelectFile(node.fileIndex) }}>
          {files[node.fileIndex]?.path.split("/").at(-1)}
        </Button>
      ) : <span className="px-2 text-sm font-medium">{node.name}/</span>}
      {node.children.length > 0 && <div className="ml-3 border-l pl-2"><SourceTree nodes={node.children} files={files} activeFile={activeFile} onSelectFile={onSelectFile} /></div>}
    </li>
  ))}</ul>
}

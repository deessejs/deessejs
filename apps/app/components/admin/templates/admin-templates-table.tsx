"use client"

import { useContext, useState } from "react"
import { useTable } from "@tanstack/react-table"
import { Button } from "@workspace/ui/components/button"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  PencilIcon,
} from "lucide-react"
import { AdminTemplateEditorContext } from "./admin-template-editor"
import { AdminTemplateDeleteDraftButton } from "./admin-template-draft-deletion"
import { columns, features } from "./admin-template-columns"
import type { AdminTemplate } from "./admin-template-types"

export function AdminTemplatesTable({
  templates,
}: {
  templates: AdminTemplate[]
}) {
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([])
  const editor = useContext(AdminTemplateEditorContext)
  if (!editor) {
    throw new Error(
      "AdminTemplatesTable requires AdminTemplateEditorProvider"
    )
  }
  const table = useTable({
    features,
    columns,
    data: templates,
    state: { sorting },
    onSortingChange: setSorting,
  })

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full caption-bottom text-sm">
        <caption className="sr-only">Official templates</caption>
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className="h-11 px-4 font-medium"
                >
                  {header.isPlaceholder ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto gap-2 px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                      disabled={!header.column.getCanSort()}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                      {header.column.getCanSort() &&
                        (header.column.getIsSorted() === "asc" ? (
                          <ArrowUpIcon aria-hidden className="size-3.5" />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <ArrowDownIcon aria-hidden className="size-3.5" />
                        ) : (
                          <ArrowUpDownIcon
                            aria-hidden
                            className="size-3.5 opacity-50"
                          />
                        ))}
                    </Button>
                  )}
                </th>
              ))}
              <th scope="col" className="h-11 px-4 text-right font-medium">
                Actions
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b last:border-0">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="max-w-80 px-4 py-3">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => editor.edit(row.original)}
                  >
                    <PencilIcon aria-hidden />
                    Edit
                  </Button>
                  <AdminTemplateDeleteDraftButton template={row.original} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

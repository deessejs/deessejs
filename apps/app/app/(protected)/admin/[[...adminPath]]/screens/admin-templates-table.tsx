"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { useTable } from "@tanstack/react-table"
import { Button } from "@workspace/ui/components/button"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  PencilIcon,
} from "lucide-react"
import { AdminTemplateDeleteDraftButton } from "@/components/admin/templates/admin-template-draft-deletion"
import { columns, features } from "@/components/admin/templates/admin-template-columns"
import type { AdminTemplate } from "@/components/admin/templates/admin-template-types"
import { CreateTemplateDialog } from "@/app/(protected)/admin/[[...adminPath]]/screens/create-template-dialog"
import { ConfirmManagedDraftDeletionDialog } from "@/components/templates/confirm-managed-draft-deletion-dialog"
import type { EditableTemplate } from "@/components/admin/templates/template-form-fields"
import { isManagedDraftDeletionCandidate } from "@/components/templates/template-deletion-policy"

export function AdminTemplatesTable({
  templates,
}: {
  templates: AdminTemplate[]
}) {
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([])
  const router = useRouter()
  const [editing, setEditing] = useState<EditableTemplate | null>(null)
  const [deleting, setDeleting] = useState<AdminTemplate | null>(null)
  const [deleteMode, setDeleteMode] = useState<"draft" | "archive">("draft")
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const table = useTable({
    features,
    columns,
    data: templates,
    state: { sorting },
    onSortingChange: setSorting,
  })

  async function permanentlyDeleteDraft() {
    if (!deleting) return
    setDeleteError(null)
    setDeleteSubmitting(true)
    try {
      if (deleteMode === "draft") {
        await client.rpc.admin.templates.permanentlyDeleteDraft({
          id: deleting.id,
        })
      } else {
        await client.rpc.admin.templates.archive({ id: deleting.id })
      }
      setDeleting(null)
      toast.success(
        deleteMode === "draft"
          ? "Draft permanently deleted"
          : "Template removed from dashboard"
      )
      router.refresh()
    } catch (cause) {
      setDeleteError(
        cause instanceof ORPCError &&
          cause.code === "TEMPLATE_DELETE_UNAVAILABLE"
          ? "This draft has publication history or stored dependencies, so it cannot be deleted."
          : "The draft could not be deleted. Refresh and try again."
      )
    } finally {
      setDeleteSubmitting(false)
    }
  }

  return (
    <>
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
                      onClick={() => setEditing(row.original)}
                    >
                      <PencilIcon aria-hidden />
                      Edit
                    </Button>
                    <AdminTemplateDeleteDraftButton
                      template={row.original}
                      onDelete={(template) => {
                        setDeleteError(null)
                        setDeleteMode(
                          isManagedDraftDeletionCandidate(template)
                            ? "draft"
                            : "archive"
                        )
                        setDeleting(template)
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CreateTemplateDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        template={editing}
      />
      <ConfirmManagedDraftDeletionDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !deleteSubmitting) setDeleting(null)
        }}
        templateName={deleting?.name ?? null}
        mode={deleteMode}
        submitting={deleteSubmitting}
        error={deleteError}
        onConfirm={permanentlyDeleteDraft}
      />
    </>
  )
}

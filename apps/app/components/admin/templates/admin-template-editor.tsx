"use client"

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { CreateTemplateDialog } from "./create-template-dialog"
import type { EditableTemplate } from "./template-form-fields"

export type AdminTemplateEditorActions = {
  create: () => void
  edit: (template: EditableTemplate) => void
}

export const AdminTemplateEditorContext =
  createContext<AdminTemplateEditorActions | null>(null)

export function AdminTemplateEditorProvider({
  children,
}: {
  children: ReactNode
}) {
  const [template, setTemplate] = useState<EditableTemplate | null>(null)
  const [open, setOpen] = useState(false)

  const create = useCallback(() => {
    setTemplate(null)
    setOpen(true)
  }, [])
  const edit = useCallback((nextTemplate: EditableTemplate) => {
    setTemplate(nextTemplate)
    setOpen(true)
  }, [])
  const editor = useMemo(() => ({ create, edit }), [create, edit])

  return (
    <AdminTemplateEditorContext.Provider value={editor}>
      {children}
      <CreateTemplateDialog
        key={template?.id ?? "create"}
        open={open}
        onOpenChange={setOpen}
        template={template}
      />
    </AdminTemplateEditorContext.Provider>
  )
}

export function AdminTemplateCreateButton({ label }: { label: string }) {
  const editor = useContext(AdminTemplateEditorContext)
  if (!editor) {
    throw new Error(
      "AdminTemplateCreateButton requires AdminTemplateEditorProvider"
    )
  }

  return (
    <Button type="button" onClick={editor.create}>
      <PlusIcon aria-hidden />
      {label}
    </Button>
  )
}

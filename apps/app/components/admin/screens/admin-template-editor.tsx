"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import {
  CreateTemplateDialog,
  type SaveAdminTemplate,
} from "@/components/admin/screens/create-template-dialog.tsx"

export function AdminTemplateCreateButton({
  label,
  onSave,
}: {
  label: string
  onSave: SaveAdminTemplate
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <PlusIcon aria-hidden />
        {label}
      </Button>
      <CreateTemplateDialog
        open={open}
        onOpenChange={setOpen}
        template={null}
        onSave={onSave}
      />
    </>
  )
}

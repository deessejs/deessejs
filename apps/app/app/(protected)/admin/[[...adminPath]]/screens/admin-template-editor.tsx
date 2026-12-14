"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { CreateTemplateDialog } from "@/app/(protected)/admin/[[...adminPath]]/screens/create-template-dialog"

export function AdminTemplateCreateButton({ label }: { label: string }) {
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
      />
    </>
  )
}

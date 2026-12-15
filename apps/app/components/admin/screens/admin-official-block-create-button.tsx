"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { CreateOfficialBlockDialog } from "@/components/admin/screens/create-official-block-dialog.tsx"
import type { FormValues } from "@/components/admin/blocks/official-block-form"

export function AdminOfficialBlockCreateButton({
  label,
  onCreate,
}: {
  label: string
  onCreate: (input: FormValues) => Promise<void>
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <PlusIcon aria-hidden />
        {label}
      </Button>
      <CreateOfficialBlockDialog
        open={open}
        onOpenChange={setOpen}
        onCreate={onCreate}
        onCreated={() => router.refresh()}
      />
    </>
  )
}

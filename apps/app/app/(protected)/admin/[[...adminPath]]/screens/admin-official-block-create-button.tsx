"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { CreateOfficialBlockDialog } from "@/app/(protected)/admin/[[...adminPath]]/screens/create-official-block-dialog"

export function AdminOfficialBlockCreateButton({ label }: { label: string }) {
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
        onCreated={() => router.refresh()}
      />
    </>
  )
}

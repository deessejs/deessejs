"use client"

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { CreateOfficialBlockDialog } from "./create-official-block-dialog"

type CreateContextValue = { open: () => void }
const CreateContext = createContext<CreateContextValue | null>(null)

export function AdminOfficialBlockCreationProvider({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const openDialog = useCallback(() => setOpen(true), [])
  const contextValue = useMemo(() => ({ open: openDialog }), [openDialog])

  return (
    <CreateContext.Provider value={contextValue}>
      {children}
      <CreateOfficialBlockDialog
        open={open}
        onOpenChange={setOpen}
        onCreated={() => router.refresh()}
      />
    </CreateContext.Provider>
  )
}

export function AdminOfficialBlockCreateButton({ label }: { label: string }) {
  const context = useContext(CreateContext)
  if (!context) {
    throw new Error(
      "Official block creation requires AdminOfficialBlockCreationProvider"
    )
  }

  return (
    <Button type="button" onClick={context.open}>
      <PlusIcon aria-hidden />
      {label}
    </Button>
  )
}

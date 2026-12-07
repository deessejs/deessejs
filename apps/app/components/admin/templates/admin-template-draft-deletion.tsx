"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { ORPCError } from "@orpc/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { ConfirmManagedDraftDeletionDialog } from "@/components/templates/confirm-managed-draft-deletion-dialog"
import { Button } from "@workspace/ui/components/button"
import { Trash2Icon } from "lucide-react"
import type { AdminTemplate } from "./admin-template-types"

const DraftDeletionContext = createContext<{
  requestDelete: (template: AdminTemplate) => void
} | null>(null)

export function AdminTemplateDraftDeletionProvider({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const [template, setTemplate] = useState<AdminTemplate | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestDelete = useCallback((nextTemplate: AdminTemplate) => {
    setError(null)
    setTemplate(nextTemplate)
  }, [])
  const contextValue = useMemo(() => ({ requestDelete }), [requestDelete])

  async function permanentlyDeleteDraft() {
    if (!template) return
    setError(null)
    setSubmitting(true)
    try {
      await client.rpc.admin.templates.permanentlyDeleteDraft({
        id: template.id,
      })
      setTemplate(null)
      toast.success("Draft permanently deleted")
      router.refresh()
    } catch (cause) {
      setError(
        cause instanceof ORPCError &&
          cause.code === "TEMPLATE_DELETE_UNAVAILABLE"
          ? "This draft has publication history or stored dependencies, so it cannot be deleted."
          : "The draft could not be deleted. Refresh and try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DraftDeletionContext.Provider value={contextValue}>
      {children}
      <ConfirmManagedDraftDeletionDialog
        open={template !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setTemplate(null)
        }}
        templateName={template?.name ?? null}
        submitting={submitting}
        error={error}
        onConfirm={permanentlyDeleteDraft}
      />
    </DraftDeletionContext.Provider>
  )
}

export function AdminTemplateDeleteDraftButton({
  template,
}: {
  template: AdminTemplate
}) {
  const context = useContext(DraftDeletionContext)
  if (!context) {
    throw new Error("AdminTemplateDeleteDraftButton requires its provider")
  }
  const canDelete = [
    template.sourceType === "managed",
    template.access === "free",
    !template.installable,
    !template.imageUrl,
    !template.previewImageUrl,
    !template.canonicalUrl,
    !template.hasPublicationHistory,
  ].every(Boolean)

  if (!canDelete) return null

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      onClick={() => context.requestDelete(template)}
    >
      <Trash2Icon aria-hidden />
      Delete draft
    </Button>
  )
}

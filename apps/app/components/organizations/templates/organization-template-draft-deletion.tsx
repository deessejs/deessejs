"use client"

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { ORPCError } from "@orpc/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { ConfirmManagedDraftDeletionDialog } from "@/components/templates/confirm-managed-draft-deletion-dialog"
import type { OrganizationTemplate } from "./template-table-model"

export const OrganizationTemplateDraftDeletionContext = createContext<{
  requestDelete: (template: OrganizationTemplate) => void
} | null>(null)

export function OrganizationTemplateDraftDeletionProvider({
  children,
}: {
  children: ReactNode
}) {
  const { slug } = useOrganization()
  const router = useRouter()
  const [template, setTemplate] = useState<OrganizationTemplate | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestDelete = useCallback((nextTemplate: OrganizationTemplate) => {
    setError(null)
    setTemplate(nextTemplate)
  }, [])
  const contextValue = useMemo(() => ({ requestDelete }), [requestDelete])

  async function permanentlyDeleteDraft() {
    if (!template) return
    setError(null)
    setSubmitting(true)
    try {
      await client.rpc.organization.templates.permanentlyDeleteDraft({
        organizationSlug: slug,
        templateId: template.id,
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
    <OrganizationTemplateDraftDeletionContext.Provider value={contextValue}>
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
    </OrganizationTemplateDraftDeletionContext.Provider>
  )
}

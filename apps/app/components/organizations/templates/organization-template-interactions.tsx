"use client"

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { client } from "@/lib/client"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { PlusIcon } from "lucide-react"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { CreateOrganizationTemplateDialog } from "./create-organization-template-dialog"
import { RequestTemplatePublicationDialog } from "./request-template-publication-dialog"
import { OrganizationTemplateUnpublishDialog } from "./organization-template-unpublish-dialog"
import type { OrganizationTemplate } from "./template-table-model"

export type OrganizationTemplateActions = {
  organizationName: string
  canManage: boolean
  actionError: string | null
  openCreate: () => void
  requestPublication: (template: OrganizationTemplate) => void
  withdrawPublication: (templateId: string) => void
  unpublishPublication: (template: OrganizationTemplate) => void
}

export const OrganizationTemplateActionsContext =
  createContext<OrganizationTemplateActions | null>(null)

export function OrganizationTemplateInteractionsProvider({
  children,
}: {
  children: ReactNode
}) {
  const { slug, name, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const router = useRouter()
  const searchParams = useSearchParams()
  const [dialogOpen, setDialogOpen] = useState(
    searchParams.get("create") === "1"
  )
  const [publicationDialogOpen, setPublicationDialogOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [unpublishTemplate, setUnpublishTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [unpublishSubmitting, setUnpublishSubmitting] = useState(false)

  const requestPublication = useCallback((template: OrganizationTemplate) => {
    setSelectedTemplate(template)
    setPublicationDialogOpen(true)
  }, [])

  const withdrawPublication = useCallback(
    async (templateId: string) => {
      setActionError(null)
      try {
        await client.rpc.organization.templates.withdraw({
          organizationSlug: slug,
          templateId,
        })
        router.refresh()
      } catch (error) {
        setActionError(
          error instanceof ORPCError
            ? "The request is no longer pending. Refresh and try again."
            : "The request could not be withdrawn. Try again."
        )
      }
    },
    [router, slug]
  )

  const unpublish = useCallback(async () => {
    if (!unpublishTemplate?.currentPublicationId) return
    setActionError(null)
    setUnpublishSubmitting(true)
    try {
      await client.rpc.organization.templates.unpublish({
        organizationSlug: slug,
        templateId: unpublishTemplate.id,
        publicationId: unpublishTemplate.currentPublicationId,
      })
      setUnpublishTemplate(null)
      toast.success("Template unpublished")
      router.refresh()
    } catch (error) {
      setActionError(
        error instanceof ORPCError &&
          error.code === "TEMPLATE_PUBLICATION_NOT_CURRENT"
          ? "This publication has changed. Refresh and try again."
          : "The template could not be unpublished. Try again."
      )
    } finally {
      setUnpublishSubmitting(false)
    }
  }, [router, slug, unpublishTemplate])
  const openCreate = useCallback(() => setDialogOpen(true), [])
  const contextValue = useMemo(
    () => ({
      organizationName: name,
      canManage,
      actionError,
      openCreate,
      requestPublication,
      withdrawPublication: (id: string) => void withdrawPublication(id),
      unpublishPublication: setUnpublishTemplate,
    }),
    [
      actionError,
      canManage,
      name,
      openCreate,
      requestPublication,
      withdrawPublication,
    ]
  )

  return (
    <OrganizationTemplateActionsContext.Provider value={contextValue}>
      {children}
      {canManage ? (
        <>
          <CreateOrganizationTemplateDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            organizationSlug={slug}
            onCreated={() => router.refresh()}
          />
          {selectedTemplate ? (
            <RequestTemplatePublicationDialog
              open={publicationDialogOpen}
              onOpenChange={setPublicationDialogOpen}
              organizationSlug={slug}
              template={selectedTemplate}
              onSubmitted={() => router.refresh()}
            />
          ) : null}
          <OrganizationTemplateUnpublishDialog
            template={unpublishTemplate}
            error={actionError}
            submitting={unpublishSubmitting}
            onOpenChange={(open) => {
              if (!open && !unpublishSubmitting) setUnpublishTemplate(null)
            }}
            onSubmit={() => void unpublish()}
          />
        </>
      ) : null}
    </OrganizationTemplateActionsContext.Provider>
  )
}

export function OrganizationTemplateCreateButton() {
  const actions = useContext(OrganizationTemplateActionsContext)
  if (!actions) {
    throw new Error("OrganizationTemplateCreateButton requires its provider")
  }
  const { canManage, openCreate } = actions
  if (!canManage) return null

  return (
    <Button onClick={openCreate}>
      <PlusIcon aria-hidden />
      Add template
    </Button>
  )
}

"use client"

import {
  createContext,
  useContext,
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
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("create") === "1")
  const [publicationDialogOpen, setPublicationDialogOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [unpublishTemplate, setUnpublishTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [unpublishSubmitting, setUnpublishSubmitting] = useState(false)

  function requestPublication(template: OrganizationTemplate) {
    setSelectedTemplate(template)
    setPublicationDialogOpen(true)
  }

  async function withdrawPublication(templateId: string) {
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
  }

  async function unpublish() {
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
  }

  return (
    <OrganizationTemplateActionsContext.Provider
      value={{
        organizationName: name,
        canManage,
        actionError,
        openCreate: () => setDialogOpen(true),
        requestPublication,
        withdrawPublication: (id) => void withdrawPublication(id),
        unpublishPublication: setUnpublishTemplate,
      }}
    >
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

export function OrganizationTemplatesDescription() {
  const actions = useContext(OrganizationTemplateActionsContext)
  if (!actions) {
    throw new Error("OrganizationTemplatesDescription requires its provider")
  }
  const { organizationName } = actions
  return (
    <p className="text-sm text-muted-foreground">
      Private templates for {organizationName}. Only members of this
      organization can see them.
    </p>
  )
}

export function OrganizationTemplatesEmptyState() {
  const actions = useContext(OrganizationTemplateActionsContext)
  if (!actions) {
    throw new Error("OrganizationTemplatesEmptyState requires its provider")
  }
  const { canManage, openCreate } = actions
  return (
    <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <h3 className="text-lg font-semibold">No templates yet</h3>
      <p className="max-w-md text-sm text-muted-foreground">
        {canManage
          ? "Add a public GitHub repository to create the first private template for this organization."
          : "An organization owner or admin can add the first private template."}
      </p>
      {canManage ? (
        <Button onClick={openCreate}>
          <PlusIcon aria-hidden />
          Add your first template
        </Button>
      ) : null}
    </section>
  )
}

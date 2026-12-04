"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { toast } from "sonner"
import { CreateOrganizationTemplateDialog } from "./create-organization-template-dialog"
import { RequestTemplatePublicationDialog } from "./request-template-publication-dialog"
import type { OrganizationTemplate } from "./template-table-model"
import { OrganizationTemplatesHeader } from "./organization-templates-header.js"
import { OrganizationTemplatesContent } from "./organization-templates-content.js"
import { UnpublishTemplateDialog } from "./organization-template-unpublish-dialog.js"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"

export function OrganizationTemplatesPage({
  templates,
  fetchError,
}: {
  templates: OrganizationTemplate[]
  fetchError: string | null
}) {
  const { slug: organizationSlug, name: organizationName, role } = useOrganization()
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

  async function withdrawPublication(templateId: string) {
    setActionError(null)
    try {
      await client.rpc.organization.templates.withdraw({
        organizationSlug,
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
        organizationSlug,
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
    <div className="flex w-full flex-col gap-6">
      <OrganizationTemplatesHeader
        organizationName={organizationName}
        canManage={canManage}
        onAdd={() => setDialogOpen(true)}
      />
      <OrganizationTemplatesContent
        templates={templates}
        organizationName={organizationName}
        canManage={canManage}
        fetchError={fetchError}
        onAdd={() => setDialogOpen(true)}
        onRequestPublication={(template) => {
          setSelectedTemplate(template)
          setPublicationDialogOpen(true)
        }}
        onWithdrawPublication={(templateId) =>
          void withdrawPublication(templateId)
        }
        onUnpublishPublication={setUnpublishTemplate}
        actionError={actionError}
      />
      {canManage && (
        <CreateOrganizationTemplateDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          organizationSlug={organizationSlug}
          onCreated={() => router.refresh()}
        />
      )}
      {canManage && selectedTemplate ? (
        <RequestTemplatePublicationDialog
          open={publicationDialogOpen}
          onOpenChange={setPublicationDialogOpen}
          organizationSlug={organizationSlug}
          template={selectedTemplate}
          onSubmitted={() => router.refresh()}
        />
      ) : null}
      <UnpublishTemplateDialog
        open={canManage && unpublishTemplate !== null}
        onOpenChange={(open) => {
          if (!open && !unpublishSubmitting) setUnpublishTemplate(null)
        }}
        template={unpublishTemplate}
        actionError={actionError}
        submitting={unpublishSubmitting}
        onCancel={() => setUnpublishTemplate(null)}
        onConfirm={() => void unpublish()}
      />
    </div>
  )
}

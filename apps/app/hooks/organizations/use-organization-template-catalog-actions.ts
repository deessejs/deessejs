"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ORPCError } from "@orpc/client"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"
import { isManagedDraftDeletionCandidate } from "@/components/templates/template-deletion-policy"

export function useOrganizationTemplateCatalogActions() {
  const { slug } = useOrganization()
  const router = useRouter()
  const [selectedTemplate, setSelectedTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [publicationOpen, setPublicationOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [unpublishTemplate, setUnpublishTemplate] =
    useState<OrganizationTemplate | null>(null)
  const [unpublishSubmitting, setUnpublishSubmitting] = useState(false)
  const [draftToDelete, setDraftToDelete] =
    useState<OrganizationTemplate | null>(null)
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleteMode, setDeleteMode] = useState<"draft" | "archive">("draft")

  function requestPublication(template: OrganizationTemplate) {
    setSelectedTemplate(template)
    setPublicationOpen(true)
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

  function requestDraftDeletion(template: OrganizationTemplate) {
    setDeleteError(null)
    setDeleteMode(
      isManagedDraftDeletionCandidate(template) ? "draft" : "archive"
    )
    setDraftToDelete(template)
  }

  async function permanentlyDeleteDraft() {
    if (!draftToDelete) return
    setDeleteError(null)
    setDeleteSubmitting(true)
    try {
      if (deleteMode === "draft") {
        await client.rpc.organization.templates.permanentlyDeleteDraft({
          organizationSlug: slug,
          templateId: draftToDelete.id,
        })
      } else {
        await client.rpc.organization.templates.archive({
          organizationSlug: slug,
          templateId: draftToDelete.id,
        })
      }
      setDraftToDelete(null)
      toast.success(
        deleteMode === "draft"
          ? "Draft permanently deleted"
          : "Template deleted"
      )
      router.refresh()
    } catch (cause) {
      setDeleteError(
        cause instanceof ORPCError &&
          cause.code === "TEMPLATE_DELETE_UNAVAILABLE"
          ? "This draft has publication history or stored dependencies, so it cannot be deleted."
          : "The draft could not be deleted. Refresh and try again."
      )
    } finally {
      setDeleteSubmitting(false)
    }
  }

  return {
    actionError,
    requestPublication,
    publicationOpen,
    setPublicationOpen,
    selectedTemplate,
    withdrawPublication,
    unpublishTemplate,
    setUnpublishTemplate,
    unpublishSubmitting,
    unpublish,
    requestDraftDeletion,
    draftToDelete,
    setDraftToDelete,
    deleteSubmitting,
    deleteError,
    deleteMode,
    permanentlyDeleteDraft,
    slug,
  }
}

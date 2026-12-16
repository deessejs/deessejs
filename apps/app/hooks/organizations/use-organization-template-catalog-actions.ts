"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"
import { isManagedDraftDeletionCandidate } from "@/components/templates/template-deletion-policy"

export type OrganizationTemplateCatalogServices = {
  withdrawPublication: (templateId: string) => Promise<void>
  unpublish: (input: {
    templateId: string
    publicationId: string
  }) => Promise<void>
  deleteDraft: (templateId: string) => Promise<void>
  archive: (templateId: string) => Promise<void>
}

export function useOrganizationTemplateCatalogActions(
  services: OrganizationTemplateCatalogServices
) {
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
      await services.withdrawPublication(templateId)
      router.refresh()
    } catch (error) {
      setActionError(messageOf(error))
    }
  }

  async function unpublish() {
    if (!unpublishTemplate?.currentPublicationId) return
    setActionError(null)
    setUnpublishSubmitting(true)
    try {
      await services.unpublish({
        templateId: unpublishTemplate.id,
        publicationId: unpublishTemplate.currentPublicationId,
      })
      setUnpublishTemplate(null)
      toast.success("Template unpublished")
      router.refresh()
    } catch (error) {
      setActionError(messageOf(error))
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
      const remove =
        deleteMode === "draft" ? services.deleteDraft : services.archive
      await remove(draftToDelete.id)
      setDraftToDelete(null)
      toast.success(
        deleteMode === "draft"
          ? "Draft permanently deleted"
          : "Template deleted"
      )
      router.refresh()
    } catch (error) {
      setDeleteError(messageOf(error))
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
  }
}

export type OrganizationTemplateCatalogActions = ReturnType<
  typeof useOrganizationTemplateCatalogActions
>

function messageOf(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The template action could not be completed. Try again."
}

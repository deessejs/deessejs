"use client"

import { ORPCError } from "@orpc/client"
import { toast } from "sonner"
import { TEMPLATE_IMAGE_FILENAMES } from "@workspace/core/templates/image-names"
import { client } from "@/lib/client"
import { repositoryUrlForSource } from "@/lib/template-source-form"
import type {
  EditableTemplate,
  TemplateFormValues,
} from "@/components/admin/templates/template-form-fields"
import type { AdminTemplate } from "@/components/admin/templates/admin-template-types"
import { AdminTemplateCreateButton } from "@/components/admin/screens/admin-template-editor.tsx"
import { AdminTemplatesCatalog } from "@/components/admin/screens/admin-templates-catalog.tsx"
import type { AdminTemplateDeleteInput } from "@/components/admin/screens/admin-templates-table.tsx"
import {
  AdminTemplatePublicationReviewActions,
  type TemplatePublicationDecisionInput,
} from "@/components/admin/screens/admin-template-publication-review-actions.tsx"
import type { TemplatePublicationSubmission } from "@/components/admin/templates/admin-template-publication-types"

export function AdminTemplateCreateClient({ label }: { label: string }) {
  return <AdminTemplateCreateButton label={label} onSave={saveAdminTemplate} />
}

export function AdminTemplatesCatalogClient({
  templates,
}: {
  templates: AdminTemplate[]
}) {
  return (
    <AdminTemplatesCatalog
      templates={templates}
      onSave={saveAdminTemplate}
      onDelete={deleteAdminTemplate}
    />
  )
}

export function AdminTemplatePublicationReviewClient({
  submission,
}: {
  submission: TemplatePublicationSubmission
}) {
  return (
    <AdminTemplatePublicationReviewActions
      submission={submission}
      onDecide={decideTemplatePublication}
    />
  )
}

const TEMPLATE_SAVE_FAILURE =
  "The template could not be added. Check the details and try again."
const TEMPLATE_UPDATE_FAILURE =
  "The template could not be updated. Refresh and try again."
const TEMPLATE_REFUSALS: Record<string, string> = {
  TEMPLATE_SLUG_CONFLICT: "A template with this slug already exists.",
  TEMPLATE_GITHUB_SOURCE_INVALID: "Enter a URL for a public GitHub repository.",
  TEMPLATE_GITHUB_FETCH_FAILED:
    "GitHub data could not be fetched. Check the URL and try again.",
}

async function saveAdminTemplate(
  value: TemplateFormValues,
  template: EditableTemplate | null
) {
  const labels = value.labels
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean)
  const imageName =
    TEMPLATE_IMAGE_FILENAMES.find(
      (candidate) => candidate === value.imageName
    ) ?? null
  const fallback = template ? TEMPLATE_UPDATE_FAILURE : TEMPLATE_SAVE_FAILURE
  try {
    if (template) {
      await client.rpc.admin.templates.update({
        id: template.id,
        name: value.name,
        descriptionOverride: value.descriptionOverride.trim() || null,
        category: value.category,
        labels,
        licenseFallback: value.licenseFallback.trim() || null,
        access: value.access,
        imageName,
      })
      toast.success("Template updated")
      return
    }
    await client.rpc.admin.templates.create({
      sourceType: value.sourceType,
      ...repositoryUrlForSource(value.sourceType, value.repositoryUrl),
      slug: value.slug,
      name: value.name,
      descriptionOverride: value.descriptionOverride.trim() || null,
      category: value.category,
      labels,
      licenseFallback: value.licenseFallback.trim() || null,
      access: value.access,
      imageName,
    })
  } catch (error) {
    throw new Error(
      error instanceof ORPCError
        ? (TEMPLATE_REFUSALS[error.code] ?? fallback)
        : fallback
    )
  }
}

async function deleteAdminTemplate({ id, mode }: AdminTemplateDeleteInput) {
  try {
    if (mode === "draft") {
      await client.rpc.admin.templates.permanentlyDeleteDraft({ id })
      return
    }
    await client.rpc.admin.templates.archive({ id })
  } catch (error) {
    throw new Error(
      error instanceof ORPCError && error.code === "TEMPLATE_DELETE_UNAVAILABLE"
        ? "This draft has publication history or stored dependencies, so it cannot be deleted."
        : "The draft could not be deleted. Refresh and try again."
    )
  }
}

async function decideTemplatePublication({
  publicationId,
  approve,
  reason,
}: TemplatePublicationDecisionInput) {
  try {
    if (approve) {
      await client.rpc.admin.templates.publications.approve({ publicationId })
      return
    }
    await client.rpc.admin.templates.publications.reject({
      publicationId,
      reason,
    })
  } catch (error) {
    throw new Error(
      error instanceof ORPCError &&
        error.code === "TEMPLATE_SUBMISSION_NOT_PENDING"
        ? "Another administrator already reviewed this request. Refresh the queue."
        : "The decision could not be saved. Refresh the queue and try again."
    )
  }
}

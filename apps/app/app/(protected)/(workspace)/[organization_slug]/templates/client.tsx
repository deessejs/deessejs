"use client"

import { ORPCError } from "@orpc/client"
import { client } from "@/lib/client"
import { useOrganizationTemplateCatalogActions } from "@/hooks/organizations/use-organization-template-catalog-actions"
import type { OrganizationTemplateCatalogServices } from "@/hooks/organizations/use-organization-template-catalog-actions"
import type { CreateOrganizationTemplateInput } from "@/components/organizations/templates/create-organization-template-dialog"
import {
  genericFailure,
  refusals,
} from "@/components/organizations/templates/create-organization-template-form"
import { OrganizationTemplateCreateButton } from "@/components/organizations/templates/organization-template-interactions"
import { OrganizationTemplatesEmptyState } from "@/components/organizations/templates/organization-templates-empty-state"
import { OrganizationTemplatesTable } from "@/components/organizations/templates/organization-templates-table"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"

const PUBLICATION_SUBMIT_FAILURE =
  "The publication request could not be submitted. Try again."

const PUBLICATION_ERROR_MESSAGES: Record<string, string> = {
  TEMPLATE_SUBMISSION_CONFLICT:
    "This template already has a request waiting for review.",
  TEMPLATE_SLUG_INVALID:
    "The template slug must use lowercase letters, numbers, and hyphens.",
  TEMPLATE_LICENSE_REQUIRED:
    "Add a repository license before requesting publication.",
  TEMPLATE_GITHUB_SOURCE_INVALID:
    "The source must be a public GitHub repository.",
  TEMPLATE_GITHUB_FETCH_FAILED:
    "GitHub could not provide a fixed revision. Try again shortly.",
  TEMPLATE_DESCRIPTOR_INVALID:
    'The selected revision needs an installable "deesse-template.json" descriptor.',
}

export function OrganizationTemplateCreateClient({
  organizationSlug,
}: {
  organizationSlug: string
}) {
  return (
    <OrganizationTemplateCreateButton
      onCreate={(input) => createTemplate(organizationSlug, input)}
    />
  )
}

export function OrganizationTemplatesEmptyStateClient({
  organizationSlug,
}: {
  organizationSlug: string
}) {
  return (
    <OrganizationTemplatesEmptyState
      onCreate={(input) => createTemplate(organizationSlug, input)}
    />
  )
}

export function OrganizationTemplatesClient({
  organizationSlug,
  templates,
}: {
  organizationSlug: string
  templates: OrganizationTemplate[]
}) {
  const actions = useOrganizationTemplateCatalogActions(
    catalogServices(organizationSlug)
  )
  return (
    <OrganizationTemplatesTable
      templates={templates}
      actions={actions}
      onSubmitPublication={(templateId) =>
        submitPublication(organizationSlug, templateId)
      }
    />
  )
}

async function createTemplate(
  organizationSlug: string,
  input: CreateOrganizationTemplateInput
) {
  try {
    await client.rpc.organization.templates.create({
      organizationSlug,
      ...input,
    })
  } catch (error) {
    throw new Error(
      error instanceof ORPCError
        ? (refusals[error.code] ?? genericFailure)
        : genericFailure
    )
  }
}

async function submitPublication(organizationSlug: string, templateId: string) {
  try {
    await client.rpc.organization.templates.submit({
      organizationSlug,
      templateId,
      distributionRightsConfirmed: true,
    })
  } catch (error) {
    throw new Error(
      error instanceof ORPCError
        ? (PUBLICATION_ERROR_MESSAGES[error.code] ?? PUBLICATION_SUBMIT_FAILURE)
        : PUBLICATION_SUBMIT_FAILURE
    )
  }
}

function catalogServices(
  organizationSlug: string
): OrganizationTemplateCatalogServices {
  return {
    async withdrawPublication(templateId) {
      try {
        await client.rpc.organization.templates.withdraw({
          organizationSlug,
          templateId,
        })
      } catch (error) {
        throw new Error(
          error instanceof ORPCError
            ? "The request is no longer pending. Refresh and try again."
            : "The request could not be withdrawn. Try again."
        )
      }
    },
    async unpublish({ templateId, publicationId }) {
      try {
        await client.rpc.organization.templates.unpublish({
          organizationSlug,
          templateId,
          publicationId,
        })
      } catch (error) {
        throw new Error(
          error instanceof ORPCError &&
            error.code === "TEMPLATE_PUBLICATION_NOT_CURRENT"
            ? "This publication has changed. Refresh and try again."
            : "The template could not be unpublished. Try again."
        )
      }
    },
    async deleteDraft(templateId) {
      try {
        await client.rpc.organization.templates.permanentlyDeleteDraft({
          organizationSlug,
          templateId,
        })
      } catch (error) {
        throw deleteFailure(error)
      }
    },
    async archive(templateId) {
      try {
        await client.rpc.organization.templates.archive({
          organizationSlug,
          templateId,
        })
      } catch (error) {
        throw deleteFailure(error)
      }
    },
  }
}

function deleteFailure(error: unknown) {
  return new Error(
    error instanceof ORPCError && error.code === "TEMPLATE_DELETE_UNAVAILABLE"
      ? "This draft has publication history or stored dependencies, so it cannot be deleted."
      : "The draft could not be deleted. Refresh and try again."
  )
}

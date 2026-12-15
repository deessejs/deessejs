import { orpc } from "@/lib/orpc"
import { AdminBlocksScreen } from "@/components/admin/screens/blocks"
import { AdminBlockSubmissionsScreen } from "@/components/admin/screens/block-submissions"
import { AdminProjectInquiriesScreen } from "@/components/admin/screens/project-inquiries"
import { AdminFeatureFlagsScreen } from "@/components/admin/screens/feature-flags"
import { AdminTemplatesScreen } from "@/components/admin/screens/templates"
import { AdminTemplateSubmissionsScreen } from "@/components/admin/screens/template-submissions"
import {
  AdminTemplateCreateClient,
  AdminTemplatePublicationReviewClient,
  AdminTemplatesCatalogClient,
} from "@/app/(protected)/admin/[[...adminPath]]/client"
import {
  AdminBlockSubmissionReviewClient,
  AdminOfficialBlockCreateClient,
  PlaybookSignupsClient,
  ProjectInquiriesClient,
  ManagedDatabasesFlagClient,
} from "@/app/(protected)/admin/[[...adminPath]]/screens/client"

export async function BlocksScreen() {
  const { blocks } = await orpc.admin.blocks.listOfficial()
  return (
    <AdminBlocksScreen
      blocks={blocks}
      createButton={
        <AdminOfficialBlockCreateClient label="Add official block" />
      }
      emptyCreateButton={
        <AdminOfficialBlockCreateClient label="Add the first official block" />
      }
    />
  )
}

export async function BlockSubmissionsScreen() {
  const result = await orpc.admin.templates.blockPublications.list()
  return (
    <AdminBlockSubmissionsScreen
      hasSubmissions={result.submissions.length > 0}
      review={
        <AdminBlockSubmissionReviewClient submissions={result.submissions} />
      }
    />
  )
}

export async function TemplatesScreen() {
  const result = await orpc.admin.templates.list()
  return (
    <AdminTemplatesScreen
      createButton={<AdminTemplateCreateClient label="Add template" />}
      catalog={<AdminTemplatesCatalogClient templates={result.templates} />}
    />
  )
}

export async function TemplateSubmissionsScreen() {
  const result = await orpc.admin.templates.publications.list()
  return (
    <AdminTemplateSubmissionsScreen
      submissions={result.submissions}
      renderReview={(submission) => (
        <AdminTemplatePublicationReviewClient submission={submission} />
      )}
    />
  )
}

export function FeatureFlagsScreen() {
  return <AdminFeatureFlagsScreen control={<ManagedDatabasesFlagClient />} />
}

export function PlaybookScreen() {
  return <PlaybookSignupsClient />
}

export function ProjectInquiriesScreen() {
  return <AdminProjectInquiriesScreen workspace={<ProjectInquiriesClient />} />
}

import { notFound } from "next/navigation"
import { orpc } from "@/lib/orpc"
import { AdminBlocksScreen } from "@/components/admin/screens/blocks.tsx"
import { AdminBlockSubmissionsScreen } from "@/components/admin/screens/block-submissions.tsx"
import { DesignSystemRegistryView } from "@/components/admin/screens/registry-list.tsx"
import { AdminProjectInquiriesScreen } from "@/components/admin/screens/project-inquiries.tsx"
import { AdminFeatureFlagsScreen } from "@/components/admin/screens/feature-flags.tsx"
import { AdminTemplatesScreen } from "@/components/admin/screens/templates.tsx"
import { AdminTemplateSubmissionsScreen } from "@/components/admin/screens/template-submissions.tsx"
import {
  AdminBlockSubmissionReviewClient,
  AdminOfficialBlockCreateClient,
  AdminTemplateCreateClient,
  AdminTemplatePublicationReviewClient,
  AdminTemplatesCatalogClient,
} from "@/app/(protected)/admin/[[...adminPath]]/client"
import {
  PlaybookSignupsClient,
  ProjectInquiriesClient,
  ManagedDatabasesFlagClient,
  DesignSystemEditorClient,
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

async function DesignSystemRegistryScreen({
  kind,
}: {
  kind: "component" | "section"
}) {
  const { items } = await orpc.admin.designSystem.list()
  return (
    <DesignSystemRegistryView
      kind={kind}
      items={items.filter((item) => item.kind === kind)}
    />
  )
}

async function getDesignSystemItem(itemId: string) {
  try {
    return await orpc.admin.designSystem.get({ itemId })
  } catch (error) {
    if (error instanceof Error && error.message.includes("NOT_FOUND"))
      return null
    throw error
  }
}

export async function DesignSystemItemScreen({
  params,
}: {
  params: { itemId: string }
}) {
  const { itemId } = params
  if (itemId === "components")
    return <DesignSystemRegistryScreen kind="component" />
  if (itemId === "sections")
    return <DesignSystemRegistryScreen kind="section" />
  const item = await getDesignSystemItem(itemId)
  if (!item) notFound()
  return (
    <div className="mx-auto max-w-5xl">
      <DesignSystemEditorClient initial={item} />
    </div>
  )
}

export async function DesignSystemItemNewScreen({
  params,
}: {
  params: { itemId: string }
}) {
  const { itemId } = params
  if (itemId !== "components" && itemId !== "sections") notFound()
  return (
    <DesignSystemEditorClient
      kind={itemId === "components" ? "component" : "section"}
    />
  )
}

export async function DesignSystemItemEditScreen({
  params,
}: {
  params: { itemId: string; registryItemId: string }
}) {
  const { itemId, registryItemId } = params
  if (itemId !== "components" && itemId !== "sections") notFound()
  const item = await orpc.admin.designSystem.get({ itemId: registryItemId })
  const expectedKind = itemId === "components" ? "component" : "section"
  if (item.item.kind !== expectedKind) notFound()
  return <DesignSystemEditorClient initial={item} />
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

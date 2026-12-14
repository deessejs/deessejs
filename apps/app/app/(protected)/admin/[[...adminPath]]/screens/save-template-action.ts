import { toast } from "sonner"
import { TEMPLATE_IMAGE_FILENAMES } from "@workspace/core/templates/image-names"
import { client } from "@/lib/client"
import { repositoryUrlForSource } from "@/lib/template-source-form"
import type { EditableTemplate, TemplateFormValues } from "@/components/admin/templates/template-form-fields"

export async function saveTemplate(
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
}

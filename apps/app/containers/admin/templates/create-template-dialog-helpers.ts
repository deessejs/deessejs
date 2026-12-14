import { ORPCError } from "@orpc/client"
import { CATEGORY_SLUGS } from "@workspace/core/templates/labels"
import type { EditableTemplate, TemplateFormValues } from "@/components/admin/templates/template-form-fields"
import { switchTemplateSource } from "@/lib/template-source-form"

const defaults: TemplateFormValues = {
  sourceType: "github",
  repositoryUrl: "",
  slug: "",
  name: "",
  descriptionOverride: "",
  category: "saas",
  labels: "",
  licenseFallback: "",
  access: "free",
  imageName: "none",
}

const FAILURE_MESSAGE =
  "The template could not be added. Check the details and try again."
const REFUSALS: Record<string, string> = {
  TEMPLATE_SLUG_CONFLICT: "A template with this slug already exists.",
  TEMPLATE_GITHUB_SOURCE_INVALID: "Enter a URL for a public GitHub repository.",
  TEMPLATE_GITHUB_FETCH_FAILED:
    "GitHub data could not be fetched. Check the URL and try again.",
}

export function getDefaultValues(template: EditableTemplate | null) {
  if (!template) return defaults
  return {
    ...defaults,
    repositoryUrl: template.canonicalUrl ?? "",
    slug: template.slug,
    name: template.name,
    descriptionOverride: template.descriptionOverride ?? "",
    category:
      CATEGORY_SLUGS.find((category) => category === template.category) ??
      "saas",
    labels: template.labels.join(", "),
    licenseFallback: template.licenseFallback ?? "",
    access: template.access,
    imageName: template.imageName ?? "none",
  }
}


export function getFailureMessage(error: unknown, isEditing: boolean) {
  const fallbackMessage = isEditing
    ? "The template could not be updated. Refresh and try again."
    : FAILURE_MESSAGE
  return error instanceof ORPCError
    ? (REFUSALS[error.code] ?? fallbackMessage)
    : fallbackMessage
}

export function changeTemplateField(
  name: keyof TemplateFormValues,
  value: string,
  values: TemplateFormValues,
  setFieldValue: (name: keyof TemplateFormValues, value: string) => void
) {
  switch (name) {
    case "category": {
      const category = CATEGORY_SLUGS.find((item) => item === value)
      if (category) setFieldValue("category", category)
      return
    }
    case "access":
      if (value === "free" || value === "paid") {
        setFieldValue("access", value)
      }
      return
    case "sourceType":
      if (value === "github" || value === "managed") {
        const next = switchTemplateSource(values, value)
        setFieldValue("sourceType", next.sourceType)
        setFieldValue("repositoryUrl", next.repositoryUrl)
      }
      return
    case "repositoryUrl":
    case "slug":
    case "name":
    case "descriptionOverride":
    case "labels":
    case "licenseFallback":
    case "imageName":
      setFieldValue(name, value)
  }
}

export function closeTemplateDialog(
  next: boolean,
  isSubmitting: boolean,
  reset: () => void,
  clearFailure: () => void,
  onOpenChange: (open: boolean) => void
) {
  if (!next && !isSubmitting) {
    clearFailure()
    reset()
  }
  onOpenChange(next)
}

export function getSubmitLabel(
  isSubmitting: boolean,
  isEditing: boolean,
  isGitHubSource: boolean
) {
  if (!isSubmitting) return isEditing ? "Save changes" : "Add template"
  if (isEditing) return "Saving…"
  return isGitHubSource ? "Fetching from GitHub…" : "Creating entry…"
}

export function getFieldError(error: unknown): string | undefined {
  if (typeof error === "string") return error
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message
  }
  return undefined
}

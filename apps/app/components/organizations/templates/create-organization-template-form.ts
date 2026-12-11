import { z } from "zod"
import { CATEGORY_SLUGS } from "@workspace/core/templates/labels"

export const formSchema = z
  .object({
    sourceType: z.enum(["github", "managed"]),
    repositoryUrl: z.string().trim().max(2048),
    slug: z.string().trim().min(1, "Enter a template slug.").max(100),
    name: z.string().trim().min(1, "Enter a display name.").max(200),
    descriptionOverride: z.string().max(10000),
    category: z.enum(CATEGORY_SLUGS),
    labels: z.string(),
    licenseFallback: z.string().max(128),
  })
  .superRefine((value, context) => {
    if (value.sourceType === "github" && !value.repositoryUrl)
      context.addIssue({
        code: "custom",
        path: ["repositoryUrl"],
        message: "Enter a GitHub repository URL.",
      })
  })

export type FormValues = z.infer<typeof formSchema>

export const defaults: FormValues = {
  sourceType: "github",
  repositoryUrl: "",
  slug: "",
  name: "",
  descriptionOverride: "",
  category: "saas",
  labels: "",
  licenseFallback: "",
}

export const genericFailure =
  "The template could not be added. Check the details and try again."
export const refusals: Record<string, string> = {
  ORGANIZATION_ACCESS_DENIED:
    "Only organization owners and admins can add templates.",
  TEMPLATE_SLUG_CONFLICT:
    "This organization already has a template with this slug.",
  TEMPLATE_GITHUB_SOURCE_INVALID: "Enter a URL for a public GitHub repository.",
  TEMPLATE_GITHUB_FETCH_FAILED:
    "GitHub data could not be fetched. Check the URL and try again.",
}

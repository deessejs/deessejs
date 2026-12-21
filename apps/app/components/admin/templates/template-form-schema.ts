import { CATEGORY_SLUGS } from "@workspace/core/templates/labels"
import { z } from "zod"

export const templateFormSchema = z
  .object({
    sourceType: z.enum(["github", "managed"]),
    repositoryUrl: z.string().trim().max(2048),
    slug: z.string().trim().min(1, "Enter a public template slug.").max(100),
    name: z.string().trim().min(1, "Enter a display name.").max(200),
    descriptionOverride: z.string().max(10000),
    category: z.enum(CATEGORY_SLUGS),
    labels: z.string(),
    licenseFallback: z.string().max(128),
    access: z.enum(["free", "paid"]),
    imageName: z.string(),
  })
  .superRefine((value, context) => {
    if (value.sourceType === "github" && !value.repositoryUrl) {
      context.addIssue({
        code: "custom",
        path: ["repositoryUrl"],
        message: "Enter a GitHub repository URL.",
      })
    }
  })

export type TemplateFormValues = z.infer<typeof templateFormSchema>

export type EditableTemplate = {
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  canonicalUrl: string | null
  category: string
  labels: string[]
  licenseFallback: string | null
  access: "free" | "paid"
  imageName: string | null
}

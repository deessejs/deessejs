import { z } from "zod"

export const schema = z.object({
  repositoryUrl: z.string().trim().url("Enter a valid GitHub repository URL."),
  slug: z.string().trim().min(1, "Enter a block slug.").max(100),
  name: z.string().trim().min(1, "Enter a display name.").max(200),
  category: z.string().trim().min(1, "Enter a category.").max(64),
  subdirectory: z.string().trim(),
  description: z.string().max(10000),
})

export type FormValues = z.infer<typeof schema>
export const defaults: FormValues = {
  repositoryUrl: "",
  slug: "",
  name: "",
  category: "integration",
  subdirectory: "",
  description: "",
}

export const failures: Record<string, string> = {
  ORGANIZATION_ACCESS_DENIED:
    "Only organization owners and admins can add blocks.",
  BLOCK_SLUG_CONFLICT: "This organization already has a block with this slug.",
  BLOCK_GITHUB_SOURCE_INVALID: "Enter a URL for a public GitHub repository.",
  BLOCK_GITHUB_FETCH_FAILED:
    "GitHub could not read this repository. Check the URL and try again.",
  BLOCK_DESCRIPTOR_INVALID:
    "The repository needs a valid deesse-block.json descriptor.",
}

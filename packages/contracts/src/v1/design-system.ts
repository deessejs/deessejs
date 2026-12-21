import { z } from "zod"

/** Global Components and Sections registry data. TSX values are plain text. */
export const DesignSystemKindV1 = z.enum(["component", "section"])

const registryFileV1 = z
  .object({
    path: z.string().min(1).max(240),
    type: z.enum([
      "registry:lib",
      "registry:block",
      "registry:component",
      "registry:ui",
      "registry:hook",
      "registry:theme",
      "registry:page",
      "registry:file",
      "registry:style",
      "registry:base",
      "registry:item",
    ]),
    target: z.string().min(1).max(240).optional(),
    content: z.string().max(131_072),
  })
  .strict()
  .superRefine((file, context) => {
    if ((file.type === "registry:file" || file.type === "registry:page") && !file.target) {
      context.addIssue({ code: "custom", path: ["target"], message: `${file.type} files require a target.` })
    }
  })

export const DesignSystemRegistryItemV1 = z
  .object({
    $schema: z.literal("https://ui.shadcn.com/schema/registry-item.json"),
    name: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    type: z.enum(["registry:ui", "registry:component", "registry:block"]),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(2_000),
    dependencies: z.array(z.string().min(1).max(128)).max(32),
    devDependencies: z.array(z.string().min(1).max(128)).max(32).optional(),
    registryDependencies: z.array(z.string().min(1).max(512)).max(32),
    categories: z.array(z.string().trim().min(1).max(64)).max(32),
    files: z.array(registryFileV1).min(1).max(16),
  })
  .strict()

export const DesignSystemMetadataV1 = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(2_000),
    category: z.string().trim().min(1).max(80),
    tags: z.array(z.string().trim().min(1).max(64)).max(32),
    sortOrder: z.number().int().min(0).max(100_000),
  })
  .strict()

export const PublishedDesignSystemEntryV1 = z.object({
  kind: DesignSystemKindV1,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  type: z.enum(["registry:ui", "registry:component", "registry:block"]),
  version: z.number().int().positive(),
  metadata: DesignSystemMetadataV1,
  registryItem: DesignSystemRegistryItemV1,
  previewPath: z.string().startsWith("/").nullable(),
  contentDigest: z.string().regex(/^[a-f0-9]{64}$/),
}).strict()

export type DesignSystemKindV1 = z.infer<typeof DesignSystemKindV1>
export type DesignSystemMetadataV1 = z.infer<typeof DesignSystemMetadataV1>
export type DesignSystemRegistryItemV1 = z.infer<
  typeof DesignSystemRegistryItemV1
>

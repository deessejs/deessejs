import { z } from "zod"

/** Sanitized metadata for public template discovery. Artifact and storage identifiers are deliberately absent. */
export const PublicTemplateProjectionV1 = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  owner: z.string().min(1).nullable(),
  repo: z.string().min(1).nullable(),
  license: z.string(),
  category: z.string().min(1),
  labels: z.array(z.string()),
  access: z.enum(["free", "paid"]),
  sourceType: z.enum(["github", "managed"]),
  updatedAt: z.string().datetime().nullable(),
  stars: z.number().int().nonnegative().nullable(),
})
export type PublicTemplateProjectionV1 = z.infer<typeof PublicTemplateProjectionV1>

const PublicOrganizationSlugV1 = z.string().min(2).max(38).regex(/^[a-z0-9](?:[a-z0-9-]{0,36}[a-z0-9])$/)

/** Discoverable metadata for approved current official and community blocks. Descriptors and artifact locators stay private. */
export const PublicBlockProjectionV1 = z.object({
  owner: z.discriminatedUnion("type", [
    z.object({ type: z.literal("official") }),
    z.object({ type: z.literal("community"), organizationSlug: PublicOrganizationSlugV1 }),
  ]),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  category: z.string().min(1),
  access: z.enum(["free", "paid"]),
})
export type PublicBlockProjectionV1 = z.infer<typeof PublicBlockProjectionV1>

/** Object stored in the external public projection backend, separate from V1 API responses. */
const PublicProjectionEnvelopeBaseV1 = z.object({
  format: z.literal("deessejs.public-projection"),
  version: z.literal(1),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  tag: z.string().regex(/^[a-f0-9]{64}$/),
})
export const PublicTemplateProjectionEnvelopeV1 = PublicProjectionEnvelopeBaseV1.extend({
  resource: z.literal("templates"),
  entries: z.array(PublicTemplateProjectionV1),
})
export const PublicBlockProjectionEnvelopeV1 = PublicProjectionEnvelopeBaseV1.extend({
  resource: z.literal("blocks"),
  entries: z.array(PublicBlockProjectionV1),
})
export const PublicProjectionEnvelopeV1 = z.discriminatedUnion("resource", [
  PublicTemplateProjectionEnvelopeV1,
  PublicBlockProjectionEnvelopeV1,
])
export type PublicProjectionEnvelopeV1 = z.infer<typeof PublicProjectionEnvelopeV1>

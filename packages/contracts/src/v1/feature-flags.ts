import { z } from "zod"

export const FeatureFlagKeyV1 = z.literal("managed-databases")
export const FeatureFlagEnvironmentV1 = z.enum([
  "development",
  "test",
  "preview",
  "production",
])

export const FeatureFlagStateV1 = z.object({
  key: FeatureFlagKeyV1,
  environment: FeatureFlagEnvironmentV1,
  enabled: z.boolean(),
  updatedAt: z.string().datetime().nullable(),
})

export const FeatureFlagUpdateV1 = z.object({ enabled: z.boolean() })

export const ManagedDatabasesPilotPreviewV1 = z.object({
  eligible: z.literal(true),
  projectName: z.string(),
  demonstration: z.string(),
})

export type FeatureFlagStateV1 = z.infer<typeof FeatureFlagStateV1>

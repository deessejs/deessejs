import { z } from "zod"

/** Metadata shown in project Settings. Provider values are intentionally absent. */
export const VercelProjectEnvironmentScopeV1 = z.enum(["preview", "production"])

export const VercelProjectEnvironmentVariableV1 = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  target: VercelProjectEnvironmentScopeV1,
  type: z.enum(["secret", "config", "system"]),
  updatedAt: z.number(),
  branch: z.string().nullable(),
  managedExternally: z.boolean(),
  sharedWithOtherTargets: z.boolean(),
  customEnvironment: z.boolean(),
  editable: z.boolean(),
})

export type VercelProjectEnvironmentVariableV1 = z.infer<
  typeof VercelProjectEnvironmentVariableV1
>
export type VercelProjectEnvironmentScopeV1 = z.infer<
  typeof VercelProjectEnvironmentScopeV1
>

export const FEATURE_FLAG_KEYS = ["managed-databases"] as const

export type FeatureFlagKey = (typeof FEATURE_FLAG_KEYS)[number]

export const FEATURE_FLAGS = {
  "managed-databases": { defaultEnabled: false },
} as const satisfies Record<FeatureFlagKey, { defaultEnabled: boolean }>

export type FeatureFlagEnvironment =
  | "development"
  | "test"
  | "preview"
  | "production"

export type FeatureFlagEnvironmentResult =
  | { status: "available"; environment: FeatureFlagEnvironment }
  | { status: "unavailable" }

export function isFeatureAvailableToUser(input: {
  isAdmin: boolean
  globallyEnabled: boolean
}): boolean {
  return input.isAdmin || input.globallyEnabled
}

export function resolveFeatureFlagEnvironment(input: {
  nodeEnv: string | undefined
  vercelEnv: string | undefined
}): FeatureFlagEnvironmentResult {
  if (input.vercelEnv === "production")
    return { status: "available", environment: "production" }
  if (input.vercelEnv === "preview")
    return { status: "available", environment: "preview" }
  if (input.vercelEnv === "development")
    return { status: "available", environment: "development" }
  if (input.vercelEnv !== undefined) return { status: "unavailable" }
  if (input.nodeEnv === "development")
    return { status: "available", environment: "development" }
  if (input.nodeEnv === "test")
    return { status: "available", environment: "test" }
  return { status: "unavailable" }
}

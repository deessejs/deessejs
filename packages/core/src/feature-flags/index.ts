import {
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
} from "@/feature-flags/use-cases.js"

export {
  FEATURE_FLAG_KEYS,
  FEATURE_FLAGS,
  isFeatureAvailableToUser,
  resolveFeatureFlagEnvironment,
  type FeatureFlagEnvironment,
  type FeatureFlagEnvironmentResult,
  type FeatureFlagKey,
} from "@/feature-flags/catalog.js"
export { currentFeatureFlagEnvironment } from "@/feature-flags/environment.js"
export {
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
} from "@/feature-flags/use-cases.js"
export type { ManagedDatabasesFeatureFlagView } from "@/feature-flags/use-cases.js"
export const featureFlagCapabilities = Object.freeze({
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
})

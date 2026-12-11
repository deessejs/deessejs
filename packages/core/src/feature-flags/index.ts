import {
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
} from "./use-cases.js"

export {
  FEATURE_FLAG_KEYS,
  FEATURE_FLAGS,
  isFeatureAvailableToUser,
  resolveFeatureFlagEnvironment,
  type FeatureFlagEnvironment,
  type FeatureFlagEnvironmentResult,
  type FeatureFlagKey,
} from "./catalog.js"
export { currentFeatureFlagEnvironment } from "./environment.js"
export {
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
} from "./use-cases.js"
export type { ManagedDatabasesFeatureFlagView } from "./use-cases.js"
export const featureFlagCapabilities = Object.freeze({
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
})

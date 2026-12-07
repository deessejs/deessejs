import { describe, expect, it } from "vitest"
import {
  FEATURE_FLAG_KEYS,
  FEATURE_FLAGS,
  isFeatureAvailableToUser,
  resolveFeatureFlagEnvironment,
} from "../../src/core/feature-flags/catalog.js"

describe("managed database feature flag pilot", () => {
  it("registers only the singleton managed-databases boolean, defaulting off", () => {
    expect(FEATURE_FLAG_KEYS).toEqual(["managed-databases"])
    expect(FEATURE_FLAGS["managed-databases"].defaultEnabled).toBe(false)
  })

  it("keeps admins eligible for preview while global exposure is off", () => {
    expect(
      isFeatureAvailableToUser({ isAdmin: true, globallyEnabled: false })
    ).toBe(true)
  })

  it("changes standard-user eligibility with the global value", () => {
    expect(
      isFeatureAvailableToUser({ isAdmin: false, globallyEnabled: false })
    ).toBe(false)
    expect(
      isFeatureAvailableToUser({ isAdmin: false, globallyEnabled: true })
    ).toBe(true)
  })

  it("does not map an unresolved production runtime to production", () => {
    expect(
      resolveFeatureFlagEnvironment({ nodeEnv: "production", vercelEnv: undefined })
    ).toEqual({ status: "unavailable" })
  })

  it("maps explicit Vercel environments and local development separately", () => {
    expect(
      resolveFeatureFlagEnvironment({ nodeEnv: "production", vercelEnv: "preview" })
    ).toEqual({ status: "available", environment: "preview" })
    expect(
      resolveFeatureFlagEnvironment({ nodeEnv: "development", vercelEnv: undefined })
    ).toEqual({ status: "available", environment: "development" })
    expect(
      resolveFeatureFlagEnvironment({ nodeEnv: "test", vercelEnv: undefined })
    ).toEqual({ status: "available", environment: "test" })
  })
})

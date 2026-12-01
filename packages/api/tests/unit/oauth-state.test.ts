import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@workspace/env/server", () => ({
  serverEnv: { BETTER_AUTH_SECRET: "test-secret-with-at-least-thirty-two-characters" },
}))

import {
  createIntegrationOAuthState,
  readIntegrationOAuthState,
  signIntegrationOAuthState,
} from "../../src/core/integrations/oauth-state.js"

afterEach(() => {
  vi.useRealTimers()
})

describe("Vercel OAuth state", () => {
  it("round trips the user and organization binding", () => {
    const state = createIntegrationOAuthState({
      organizationId: "org_123",
      userId: "user_123",
    })

    expect(readIntegrationOAuthState(signIntegrationOAuthState(state))).toEqual(
      state
    )
  })

  it("rejects modified, malformed, and oversized state cookies", () => {
    const signed = signIntegrationOAuthState(
      createIntegrationOAuthState({
        organizationId: "org_123",
        userId: "user_123",
      })
    )

    expect(readIntegrationOAuthState(`${signed}x`)).toBeNull()
    expect(readIntegrationOAuthState("not-a-signed-state")).toBeNull()
    expect(readIntegrationOAuthState("x".repeat(2049))).toBeNull()
  })

  it("rejects expired state and timestamps beyond the allowed lifetime", () => {
    vi.useFakeTimers()
    const now = new Date("2026-12-01T12:00:00.000Z")
    vi.setSystemTime(now)
    const state = createIntegrationOAuthState({
      organizationId: "org_123",
      userId: "user_123",
    })
    const signed = signIntegrationOAuthState(state)

    vi.setSystemTime(new Date(now.getTime() + 10 * 60 * 1000))
    expect(readIntegrationOAuthState(signed)).toBeNull()

    vi.setSystemTime(now)
    expect(
      readIntegrationOAuthState(
        signIntegrationOAuthState({ ...state, expiresAt: state.expiresAt + 1 })
      )
    ).toBeNull()
  })
})

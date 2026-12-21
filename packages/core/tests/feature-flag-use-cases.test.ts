import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  events: [] as string[],
  environment: vi.fn(),
  getState: vi.fn(),
  setState: vi.fn(),
  findProject: vi.fn(),
  getAdmin: vi.fn(),
}))

vi.mock("../src/feature-flags/environment.js", () => ({
  currentFeatureFlagEnvironment: mocks.environment,
}))
vi.mock("../src/feature-flags/persistence.js", () => ({
  findGitHubProjectForMember: mocks.findProject,
  getManagedDatabasesFeatureFlagState: mocks.getState,
  setManagedDatabasesFeatureFlagState: mocks.setState,
}))
vi.mock("../src/admin/persistence.js", () => ({
  getCurrentAdminActor: mocks.getAdmin,
}))

import {
  getManagedDatabasesFeatureFlagForCurrentEnvironment,
  previewManagedDatabasesForCaller,
  updateManagedDatabasesFeatureFlag,
} from "../src/feature-flags/use-cases.js"

describe("feature flag Core use cases", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.events.length = 0
  })

  it("keeps environment defaults and persistence inside Core", async () => {
    mocks.environment.mockReturnValue({ status: "available", environment: "preview" })
    mocks.getState.mockImplementation(async () => {
      mocks.events.push("get-state")
      return undefined
    })
    await expect(getManagedDatabasesFeatureFlagForCurrentEnvironment()).resolves.toEqual({
      kind: "available",
      state: { key: "managed-databases", environment: "preview", enabled: false, updatedAt: null },
    })
    expect(mocks.events).toEqual(["get-state"])

    mocks.setState.mockResolvedValue({ key: "managed-databases", enabled: true, updatedAt: new Date(0) })
    await expect(updateManagedDatabasesFeatureFlag({ enabled: true })).resolves.toMatchObject({
      kind: "updated",
      state: { key: "managed-databases", environment: "preview", enabled: true },
    })
    expect(mocks.setState).toHaveBeenCalledExactlyOnceWith({ environment: "preview", enabled: true })
  })

  it("checks project membership and feature entitlement in Core", async () => {
    mocks.findProject.mockImplementation(async () => {
      mocks.events.push("project")
      return { id: "project-1", name: "Project" }
    })
    mocks.environment.mockImplementation(() => {
      mocks.events.push("environment")
      return { status: "available", environment: "production" }
    })
    mocks.getState.mockImplementation(async () => {
      mocks.events.push("flag")
      return { key: "managed-databases", enabled: false, updatedAt: new Date(0) }
    })
    mocks.getAdmin.mockImplementation(async () => {
      mocks.events.push("admin")
      return null
    })

    await expect(previewManagedDatabasesForCaller({
      userId: "user-1", projectId: "project-1",
    })).resolves.toEqual({ kind: "forbidden" })
    expect(mocks.events).toEqual(["project", "environment", "flag", "admin"])

    mocks.getAdmin.mockResolvedValue({ id: "admin-1" })
    await expect(previewManagedDatabasesForCaller({
      userId: "user-1", projectId: "project-1",
    })).resolves.toEqual({ kind: "eligible", projectName: "Project" })
  })
})

import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  findManaged: vi.fn(),
  createEnvironmentAdapter: vi.fn(),
  list: vi.fn(),
  create: vi.fn(),
  replace: vi.fn(),
  remove: vi.fn(),
  env: {
    VERCEL_API_TOKEN: "dummy-token" as string | undefined,
    VERCEL_TEAM_ID: "team_operator" as string | undefined,
  },
}))

vi.mock("@workspace/database/queries/managed-vercel-projects", () => ({
  createManagedVercelProjectIntent: vi.fn(),
  findManagedVercelProjectForProject: mocks.findManaged,
  recordManagedVercelProject: vi.fn(),
  setManagedVercelProjectState: vi.fn(),
}))

vi.mock("@workspace/env/server", () => ({ serverEnv: mocks.env }))

vi.mock("../src/integrations/vercel/environment-variables.js", () => ({
  VercelEnvironmentError: class VercelEnvironmentError extends Error {
    constructor(readonly diagnostic: unknown) {
      super("safe provider error")
    }
  },
  createVercelEnvironmentVariablesAdapter: mocks.createEnvironmentAdapter,
}))

import {
  listManagedVercelEnvironmentVariables,
  ManagedVercelEnvironmentError,
} from "../src/managed-vercel-projects.js"

const input = {
  organizationId: "org_scoped",
  projectId: "deesse-project-id",
  scope: "preview" as const,
}

describe("managed Vercel environment variable ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.env.VERCEL_API_TOKEN = "dummy-token"
    mocks.env.VERCEL_TEAM_ID = "team_operator"
    mocks.findManaged.mockResolvedValue({
      state: "ready",
      vercelTeamId: "team_operator",
      vercelProjectId: "prj_server_owned",
    })
    mocks.list.mockResolvedValue([])
    mocks.createEnvironmentAdapter.mockReturnValue({
      list: mocks.list,
      create: mocks.create,
      replace: mocks.replace,
      remove: mocks.remove,
    })
  })

  it("resolves the Vercel project and team only from server configuration and stored ownership", async () => {
    await expect(listManagedVercelEnvironmentVariables(input)).resolves.toEqual(
      []
    )

    expect(mocks.findManaged).toHaveBeenCalledWith({
      organizationId: input.organizationId,
      projectId: input.projectId,
    })
    expect(mocks.createEnvironmentAdapter).toHaveBeenCalledWith({
      token: "dummy-token",
      teamId: "team_operator",
    })
    expect(mocks.list).toHaveBeenCalledWith("prj_server_owned", "preview")
  })

  it.each([
    ["missing mapping", null],
    [
      "provisioning mapping",
      {
        state: "provisioning",
        vercelTeamId: "team_operator",
        vercelProjectId: null,
      },
    ],
    [
      "unresolved project",
      { state: "ready", vercelTeamId: "team_operator", vercelProjectId: null },
    ],
  ])("fails closed for a %s", async (_case, managed) => {
    mocks.findManaged.mockResolvedValue(managed)

    await expect(
      listManagedVercelEnvironmentVariables(input)
    ).rejects.toBeInstanceOf(ManagedVercelEnvironmentError)
    expect(mocks.createEnvironmentAdapter).not.toHaveBeenCalled()
  })

  it("refuses a stored project owned by a different configured Vercel team", async () => {
    mocks.findManaged.mockResolvedValue({
      state: "ready",
      vercelTeamId: "team_other",
      vercelProjectId: "prj_other",
    })

    await expect(
      listManagedVercelEnvironmentVariables(input)
    ).rejects.toMatchObject({
      failure: "unavailable",
    })
    expect(mocks.createEnvironmentAdapter).not.toHaveBeenCalled()
  })

  it("fails closed before reading the database when managed Vercel is unconfigured", async () => {
    mocks.env.VERCEL_API_TOKEN = undefined

    await expect(
      listManagedVercelEnvironmentVariables(input)
    ).rejects.toMatchObject({
      failure: "unavailable",
    })
    expect(mocks.findManaged).not.toHaveBeenCalled()
    expect(mocks.createEnvironmentAdapter).not.toHaveBeenCalled()
  })
})

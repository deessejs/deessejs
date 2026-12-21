import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  createIntent: vi.fn(),
  recordProject: vi.fn(),
  setState: vi.fn(),
  ensureProject: vi.fn(),
}))

vi.mock("@workspace/database/queries/managed-vercel-projects", () => ({
  createManagedVercelProjectIntent: mocks.createIntent,
  recordManagedVercelProject: mocks.recordProject,
  setManagedVercelProjectState: mocks.setState,
}))

vi.mock("@workspace/env/server", () => ({
  serverEnv: {
    VERCEL_API_TOKEN: "fake-token",
    VERCEL_TEAM_ID: "team_operator",
  },
}))

vi.mock("../src/integrations/vercel/projects.js", () => ({
  VercelProjectError: class VercelProjectError extends Error {
    constructor(readonly code: string, readonly diagnostic = {
      stage: "project_lookup",
      category: "collision",
    }) { super("safe fake provider error") }
  },
  createVercelProjectAdapter: () => ({ ensureEmptyProject: mocks.ensureProject }),
}))

import { VercelProjectError } from "../src/integrations/vercel/projects.js"
import { provisionManagedVercelProject } from "../src/managed-vercel-projects.js"

const intent = {
  id: "managed-vercel:org-1:project-1",
  organizationId: "org-1",
  projectId: "project-1",
  vercelTeamId: "team_operator",
  vercelProjectId: null,
  operationKey: "managed-vercel:org-1:project-1",
  projectName: "deesse-project-1",
  state: "provisioning",
  createRequestedAt: new Date(1_000),
  createdAt: new Date(1_000),
  updatedAt: new Date(1_000),
}

describe("managed Vercel project persistence retries", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createIntent.mockResolvedValue(intent)
    mocks.ensureProject.mockResolvedValue({
      id: "prj_created",
      name: intent.projectName,
      teamId: intent.vercelTeamId,
    })
    mocks.recordProject.mockResolvedValue(undefined)
    mocks.setState.mockResolvedValue(undefined)
  })

  it("reuses the durable operation after provider success and local persistence interruption", async () => {
    mocks.recordProject.mockRejectedValueOnce(new Error("local database unavailable"))

    await expect(provisionManagedVercelProject({
      organizationId: "org-1",
      projectId: "project-1",
    })).resolves.toEqual({
      state: "error",
      diagnostic: { stage: "persistence", category: "internal" },
    })

    await expect(provisionManagedVercelProject({
      organizationId: "org-1",
      projectId: "project-1",
    })).resolves.toEqual({
      state: "ready",
      vercelTeamId: "team_operator",
      vercelProjectId: "prj_created",
    })

    expect(mocks.createIntent).toHaveBeenNthCalledWith(1, expect.objectContaining({
      id: intent.operationKey,
      operationKey: intent.operationKey,
      organizationId: "org-1",
      projectId: "project-1",
    }))
    expect(mocks.ensureProject).toHaveBeenCalledTimes(2)
    expect(mocks.ensureProject).toHaveBeenNthCalledWith(2, {
      name: intent.projectName,
      createRequestedAt: intent.createRequestedAt,
    })
  })
})

describe("managed Vercel project reuse and reconciliation", () => {
  const input = { organizationId: "org-1", projectId: "project-1" }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.recordProject.mockResolvedValue(undefined)
    mocks.setState.mockResolvedValue(undefined)
  })

  it("reuses the linked Vercel project without calling the provider again", async () => {
    mocks.createIntent.mockResolvedValue({
      ...intent,
      state: "ready",
      vercelProjectId: "prj_existing",
    })

    await expect(provisionManagedVercelProject(input)).resolves.toEqual({
      state: "ready",
      vercelTeamId: "team_operator",
      vercelProjectId: "prj_existing",
    })
    expect(mocks.ensureProject).not.toHaveBeenCalled()
    expect(mocks.recordProject).not.toHaveBeenCalled()
  })

  it("does not call the provider for an intent already marked for reconciliation", async () => {
    mocks.createIntent.mockResolvedValue({ ...intent, state: "needs_reconciliation" })

    await expect(provisionManagedVercelProject(input)).resolves.toEqual({
      state: "needs_reconciliation",
    })
    expect(mocks.ensureProject).not.toHaveBeenCalled()
  })

  it("persists reconciliation when the stored team or name no longer matches", async () => {
    mocks.createIntent.mockResolvedValue({ ...intent, vercelTeamId: "team_other" })

    await expect(provisionManagedVercelProject(input)).resolves.toEqual({
      state: "needs_reconciliation",
      diagnostic: { stage: "intent", category: "internal" },
    })
    expect(mocks.setState).toHaveBeenCalledWith(expect.objectContaining({
      id: intent.id,
      state: "needs_reconciliation",
    }))
    expect(mocks.ensureProject).not.toHaveBeenCalled()
  })

  it("persists reconciliation when the provider reports a name collision", async () => {
    mocks.createIntent.mockResolvedValue(intent)
    mocks.ensureProject.mockRejectedValueOnce(new VercelProjectError("collision", {
      stage: "project_lookup",
      category: "collision",
    }))

    await expect(provisionManagedVercelProject(input)).resolves.toEqual({
      state: "needs_reconciliation",
      diagnostic: { stage: "project_lookup", category: "collision" },
    })
    expect(mocks.setState).toHaveBeenCalledWith(expect.objectContaining({
      id: intent.id,
      state: "needs_reconciliation",
    }))
    expect(mocks.recordProject).not.toHaveBeenCalled()
  })

  it("returns only safe provider diagnostics for API logging", async () => {
    mocks.ensureProject.mockRejectedValueOnce(new VercelProjectError("unavailable", {
      stage: "project_create",
      category: "http",
      providerStatus: 403,
    }))

    await expect(provisionManagedVercelProject(input)).resolves.toEqual({
      state: "error",
      diagnostic: {
        stage: "project_create",
        category: "http",
        providerStatus: 403,
      },
    })
  })
})

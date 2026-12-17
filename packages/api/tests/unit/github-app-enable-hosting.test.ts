import { call } from "@orpc/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { appRouter } from "../../src/orpc/index.js"

const env = vi.hoisted(() => ({
  VERCEL_API_TOKEN: "vercel-test-token" as string | undefined,
  VERCEL_TEAM_ID: "team_operator" as string | undefined,
}))
const loggerError = vi.hoisted(() => vi.fn())

vi.mock("@workspace/env/server", () => ({ serverEnv: env }))
vi.mock("../../src/constants/logger.js", () => ({
  logger: { error: loggerError, info: vi.fn(), warn: vi.fn() },
}))

const projectId = "00000000-0000-4000-8000-000000000001"
const organizationId = "org-1"

type Role = "owner" | "admin" | "member" | null

function contextFor(options: {
  role?: Role
  project?: boolean
  checkStatus?: "valid" | "invalid"
  provision?: () => Promise<unknown>
  managed?: { state: string; vercelProjectId: string | null } | null
}) {
  const provisionManagedVercelProject = vi.fn(
    options.provision ??
      (async () => ({
        state: "ready" as const,
        vercelTeamId: "team_operator",
        vercelProjectId: "prj_managed",
      }))
  )
  const readManagedVercelProject = vi.fn(async () => options.managed ?? null)
  const listManagedVercelEnvironmentVariables = vi.fn(
    async ({ scope }: { scope: "preview" | "production" }) => [
      {
        id: "env_preview",
        key: "API_TOKEN",
        target: scope,
        type: "secret",
        editable: true,
        branch: null,
        managedExternally: false,
        sharedWithOtherTargets: false,
        customEnvironment: false,
        updatedAt: 1,
        value: "must-not-be-present",
        decrypted: true,
      },
    ]
  )
  const createManagedVercelEnvironmentVariable = vi.fn(async () => undefined)
  const replaceManagedVercelEnvironmentVariable = vi.fn(async () => undefined)
  const deleteManagedVercelEnvironmentVariable = vi.fn(async () => undefined)
  const core = {
    githubApp: {
      findGitHubAppWorkspaceForMember: vi.fn(async () =>
        options.role === null
          ? null
          : { id: organizationId, slug: "acme", role: options.role ?? "owner" }
      ),
      getGitHubProject: vi.fn(async () =>
        options.project === false
          ? null
          : {
              id: projectId,
              organizationId,
              repositoryFullName: "acme/site",
              displayName: null,
            }
      ),
      getLatestGitHubProjectCheck: vi.fn(async () => ({
        status: options.checkStatus ?? "valid",
        checkedAt: new Date("2026-12-15T00:00:00.000Z"),
        commitSha: "a".repeat(40),
        formatVersion: 1,
        pathCount: 0,
        aliasCount: 0,
      })),
    },
    managedVercelProjects: {
      provisionManagedVercelProject,
      readManagedVercelProject,
      listManagedVercelEnvironmentVariables,
      createManagedVercelEnvironmentVariable,
      replaceManagedVercelEnvironmentVariable,
      deleteManagedVercelEnvironmentVariable,
    },
  }
  return {
    core,
    provisionManagedVercelProject,
    readManagedVercelProject,
    listManagedVercelEnvironmentVariables,
    createManagedVercelEnvironmentVariable,
    replaceManagedVercelEnvironmentVariable,
    deleteManagedVercelEnvironmentVariable,
    context: {
      headers: new Headers(),
      user: { id: "user-1" },
      session: { activeOrganizationId: organizationId },
      requestId: "enable-hosting-test",
      core,
    } as never,
  }
}

const input = { slug: "acme", projectId }

beforeEach(() => {
  loggerError.mockClear()
  env.VERCEL_API_TOKEN = "vercel-test-token"
  env.VERCEL_TEAM_ID = "team_operator"
})

describe("GitHub project hosting enablement", () => {
  it("provisions through the shared managed path for an owner or admin", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: "admin",
    })

    const result = await call(
      appRouter.githubApp.projects.enableHosting,
      input,
      { context }
    )

    expect(provisionManagedVercelProject).toHaveBeenCalledWith({
      organizationId,
      projectId,
    })
    expect(result).toEqual({
      hostingState: "ready",
      vercelProjectId: "prj_managed",
    })
  })

  it("returns the same Vercel project when activation is repeated", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: "owner",
    })

    const first = await call(
      appRouter.githubApp.projects.enableHosting,
      input,
      { context }
    )
    const second = await call(
      appRouter.githubApp.projects.enableHosting,
      input,
      { context }
    )

    expect(second).toEqual(first)
    expect(provisionManagedVercelProject).toHaveBeenCalledTimes(2)
  })

  it("denies a member who cannot manage the project", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: "member",
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "PROJECT_MANAGEMENT_REQUIRED" })
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("denies a caller outside the organization", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: null,
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "ORGANIZATION_ACCESS_DENIED" })
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("does not reveal a project from another organization", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: "owner",
      project: false,
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "PROJECT_NOT_FOUND" })
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("refuses a project whose configuration is not valid", async () => {
    const { context, provisionManagedVercelProject } = contextFor({
      role: "owner",
      checkStatus: "invalid",
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "PROJECT_NOT_ELIGIBLE" })
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("refuses hosting when the operator has not configured Vercel", async () => {
    env.VERCEL_API_TOKEN = undefined
    const { context, provisionManagedVercelProject } = contextFor({
      role: "owner",
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "HOSTING_NOT_CONFIGURED" })
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("reports a reconciliation state without attaching a project", async () => {
    const { context } = contextFor({
      role: "owner",
      provision: async () => ({ state: "needs_reconciliation" as const }),
    })

    await expect(
      call(appRouter.githubApp.projects.enableHosting, input, { context })
    ).rejects.toMatchObject({ code: "HOSTING_NEEDS_RECONCILIATION" })
  })

  it("reports a retryable failure without leaking provider details", async () => {
    const { context } = contextFor({
      role: "owner",
      provision: async () => ({
        state: "error" as const,
        diagnostic: {
          stage: "project_create" as const,
          category: "http" as const,
          providerStatus: 403,
        },
      }),
    })

    const error = await call(
      appRouter.githubApp.projects.enableHosting,
      input,
      {
        context,
      }
    ).catch((caught: unknown) => caught)

    expect(error).toMatchObject({ code: "HOSTING_UNAVAILABLE" })
    expect(error).not.toHaveProperty("diagnostic")
    expect(JSON.stringify(error)).not.toContain("project_create")
    expect(JSON.stringify(error)).not.toContain("vercel-test-token")
    expect(loggerError).toHaveBeenCalledWith(
      "managed_vercel_provisioning_failed",
      undefined,
      {
        requestId: "enable-hosting-test",
        stage: "project_create",
        category: "http",
        providerStatus: 403,
      }
    )
    expect(JSON.stringify(loggerError.mock.calls)).not.toContain(
      "private response detail"
    )
  })
})

describe("GitHub project hosting state", () => {
  it("returns the linked Vercel project for a managed project", async () => {
    const { context, readManagedVercelProject } = contextFor({
      role: "member",
      managed: { state: "ready", vercelProjectId: "prj_managed" },
    })

    const result = await call(appRouter.githubApp.projects.get, input, {
      context,
    })

    expect(readManagedVercelProject).toHaveBeenCalledWith({
      organizationId,
      projectId,
    })
    expect(result.project.hosting).toEqual({
      state: "ready",
      vercelProjectId: "prj_managed",
    })
    expect(result.project.hostingConfigured).toBe(true)
  })

  it("reports no hosting when the project was never enabled", async () => {
    const { context } = contextFor({ role: "member", managed: null })

    const result = await call(appRouter.githubApp.projects.get, input, {
      context,
    })

    expect(result.project.hosting).toBeNull()
  })

  it("reports a persisted reconciliation so the page does not offer a retry", async () => {
    const { context } = contextFor({
      role: "owner",
      managed: { state: "needs_reconciliation", vercelProjectId: null },
    })

    const result = await call(appRouter.githubApp.projects.get, input, {
      context,
    })

    expect(result.project.hosting).toEqual({ state: "needs_reconciliation" })
  })

  it("reports an unfinished provisioning attempt as provisioning", async () => {
    const { context } = contextFor({
      role: "owner",
      managed: { state: "provisioning", vercelProjectId: null },
    })

    const result = await call(appRouter.githubApp.projects.get, input, {
      context,
    })

    expect(result.project.hosting).toEqual({ state: "provisioning" })
  })
})

describe("managed Vercel environment variable permissions", () => {
  it("lists for project organization members without returning values", async () => {
    const { context, listManagedVercelEnvironmentVariables } = contextFor({
      role: "member",
    })
    const result = await call(
      appRouter.githubApp.projects.environmentVariables.list,
      {
        ...input,
        scope: "preview",
      },
      { context }
    )

    expect(listManagedVercelEnvironmentVariables).toHaveBeenCalledWith({
      organizationId,
      projectId,
      scope: "preview",
    })
    expect(JSON.stringify(result)).not.toContain("must-not-be-present")
  })

  it("denies members and projects outside the organization before provider access", async () => {
    const stranger = contextFor({ role: null })
    await expect(
      call(
        appRouter.githubApp.projects.environmentVariables.list,
        { ...input, scope: "preview" },
        { context: stranger.context }
      )
    ).rejects.toMatchObject({ code: "ORGANIZATION_ACCESS_DENIED" })
    expect(
      stranger.listManagedVercelEnvironmentVariables
    ).not.toHaveBeenCalled()

    const member = contextFor({ role: "member" })
    await expect(
      call(
        appRouter.githubApp.projects.environmentVariables.list,
        {
          ...input,
          scope: "production",
        },
        { context: member.context }
      )
    ).resolves.toEqual([
      {
        id: "env_preview",
        key: "API_TOKEN",
        target: "production",
        type: "secret",
        updatedAt: 1,
        branch: null,
        managedExternally: false,
        sharedWithOtherTargets: false,
        customEnvironment: false,
        editable: true,
      },
    ])
    expect(member.listManagedVercelEnvironmentVariables).toHaveBeenCalledWith({
      organizationId,
      projectId,
      scope: "production",
    })

    await expect(
      call(
        appRouter.githubApp.projects.environmentVariables.create,
        {
          ...input,
          scope: "preview",
          key: "API_TOKEN",
          value: "dummy-secret",
        },
        { context: member.context }
      )
    ).rejects.toMatchObject({ code: "PROJECT_MANAGEMENT_REQUIRED" })
    expect(member.createManagedVercelEnvironmentVariable).not.toHaveBeenCalled()

    const outside = contextFor({ role: "owner", project: false })
    await expect(
      call(
        appRouter.githubApp.projects.environmentVariables.list,
        {
          ...input,
          scope: "production",
        },
        { context: outside.context }
      )
    ).rejects.toMatchObject({ code: "PROJECT_NOT_FOUND" })
    expect(outside.listManagedVercelEnvironmentVariables).not.toHaveBeenCalled()
  })

  it("uses the organization scoped Deesse project and selected provider environment id", async () => {
    const { context, replaceManagedVercelEnvironmentVariable } = contextFor({
      role: "owner",
    })
    await call(
      appRouter.githubApp.projects.environmentVariables.replace,
      {
        ...input,
        scope: "production",
        id: "provider-env-id",
        value: "dummy-replacement",
      },
      { context }
    )

    expect(replaceManagedVercelEnvironmentVariable).toHaveBeenCalledWith({
      organizationId,
      projectId,
      scope: "production",
      id: "provider-env-id",
      value: "dummy-replacement",
    })
  })

  it("rejects browser exposed Secret keys before calling Vercel", async () => {
    const { context, createManagedVercelEnvironmentVariable } = contextFor({
      role: "owner",
    })
    await expect(
      call(
        appRouter.githubApp.projects.environmentVariables.create,
        {
          ...input,
          scope: "production",
          key: "NEXT_PUBLIC_TOKEN",
          value: "dummy-secret",
          type: "secret",
        },
        { context }
      )
    ).rejects.toMatchObject({ code: "ENVIRONMENT_VARIABLE_PUBLIC_SECRET" })
    expect(createManagedVercelEnvironmentVariable).not.toHaveBeenCalled()
  })

  it("maps provider failures without returning their details", async () => {
    const { context } = contextFor({ role: "owner" })
    const failingCore = context.core as {
      managedVercelProjects: {
        listManagedVercelEnvironmentVariables: ReturnType<typeof vi.fn>
      }
    }
    failingCore.managedVercelProjects.listManagedVercelEnvironmentVariables.mockRejectedValue(
      Object.assign(new Error("secret-bearing provider response"), {
        failure: "unavailable",
      })
    )
    const error = await call(
      appRouter.githubApp.projects.environmentVariables.list,
      {
        ...input,
        scope: "preview",
      },
      { context }
    ).catch((caught: unknown) => caught)
    expect(error).toMatchObject({ code: "HOSTING_UNAVAILABLE" })
    expect(JSON.stringify(error)).not.toContain(
      "secret-bearing provider response"
    )
  })
})

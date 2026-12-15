import { call } from "@orpc/server"
import { describe, expect, it, vi } from "vitest"
import { appRouter } from "../../src/orpc/index.js"

const projectId = "00000000-0000-4000-8000-000000000001"
const repositoryId = 123
const commitSha = "a".repeat(40)

function contextFor(role: string) {
  const provisionManagedVercelProject = vi.fn(async () => ({
    state: "ready" as const,
    vercelTeamId: "team_operator",
    vercelProjectId: "prj_managed",
  }))
  const core = {
    githubApp: {
      findGitHubAppWorkspaceForMember: vi.fn(async () => ({
        id: "org-1",
        slug: "acme",
        role,
      })),
      getGitHubInstallationId: vi.fn(async () => ({ installationId: "42" })),
      getGitHubUserAccessToken: vi.fn(async () => "github-test-token"),
      listGitHubInstallationRepositories: vi.fn(async () => ({
        totalCount: 1,
        page: 1,
        perPage: 30,
        repositories: [{
          id: repositoryId,
          name: "site",
          fullName: "acme/site",
          isPrivate: false,
          description: null,
          htmlUrl: "https://github.com/acme/site",
          defaultBranch: "main",
        }],
      })),
      inspectGitHubProjectConfig: vi.fn(async () => ({
        commitSha,
        configuration: { status: "valid", formatVersion: 1, pathCount: 0, aliasCount: 0 },
      })),
      createGitHubProject: vi.fn(async () => ({ projectId, alreadyImported: false })),
    },
    managedVercelProjects: { provisionManagedVercelProject },
  }
  return {
    core,
    provisionManagedVercelProject,
    context: {
      headers: new Headers(),
      user: { id: "user-1" },
      session: { activeOrganizationId: "org-1" },
      requestId: "hosted-import-test",
      core,
    } as never,
  }
}

const input = {
  slug: "acme",
  repositoryId,
  page: 1,
  expectedCommitSha: commitSha,
}

describe("GitHub project hosted import", () => {
  it("leaves plain import behavior unchanged and does not call hosting", async () => {
    const { context, core, provisionManagedVercelProject } = contextFor("owner")
    const result = await call(appRouter.githubApp.repositories.import, input, { context })

    expect(result).toEqual({ projectId, alreadyImported: false })
    expect(core.githubApp.createGitHubProject).toHaveBeenCalledOnce()
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })

  it("provisions only when hosted import was explicitly selected", async () => {
    const { context, provisionManagedVercelProject } = contextFor("admin")
    const result = await call(
      appRouter.githubApp.repositories.import,
      { ...input, hosting: true },
      { context }
    )

    expect(provisionManagedVercelProject).toHaveBeenCalledWith({
      organizationId: "org-1",
      projectId,
    })
    expect(result).toMatchObject({ hostingState: "ready", vercelProjectId: "prj_managed" })
  })

  it("denies project import and hosting to a non-managing organization member", async () => {
    const { context, core, provisionManagedVercelProject } = contextFor("member")

    await expect(
      call(appRouter.githubApp.repositories.import, { ...input, hosting: true }, { context })
    ).rejects.toMatchObject({ code: "ORGANIZATION_ACCESS_DENIED" })
    expect(core.githubApp.createGitHubProject).not.toHaveBeenCalled()
    expect(provisionManagedVercelProject).not.toHaveBeenCalled()
  })
})

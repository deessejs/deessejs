import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  listProjects,
  getProject,
  authenticatedClient,
  createAuthenticated,
  signedInToken,
} = vi.hoisted(() => {
  const listProjects = vi.fn()
  const getProject = vi.fn()
  const authenticatedClient = {
    githubApp: { projects: { list: listProjects, get: getProject } },
  }
  return {
    listProjects,
    getProject,
    authenticatedClient,
    createAuthenticated: vi.fn(() => authenticatedClient),
    signedInToken: vi.fn(() => "test-token"),
  }
})

vi.mock("../../src/api/client.js", () => ({
  orpc: {},
  createAuthenticatedORPCClient: createAuthenticated,
}))

vi.mock("../../src/commands/organization/shared.js", () => ({
  signedInToken,
}))

import { projectInfoCommand } from "../../src/commands/project/info.js"
import { projectListCommand } from "../../src/commands/project/list.js"

describe("project list and info commands", () => {
  let stdout: string[] = []
  let stderr: string[] = []
  let out: ReturnType<typeof vi.spyOn>
  let err: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    stdout = []
    stderr = []
    out = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      stdout.push(chunk.toString())
      return true
    })
    err = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      stderr.push(chunk.toString())
      return true
    })
    listProjects.mockReset()
    getProject.mockReset()
    createAuthenticated.mockReset().mockReturnValue(authenticatedClient)
    signedInToken.mockReset().mockReturnValue("test-token")
  })

  afterEach(() => {
    out.mockRestore()
    err.mockRestore()
    process.exitCode = undefined
  })

  it("lists only projects returned for the requested organization as JSON", async () => {
    listProjects.mockResolvedValue({ projects: [] })
    projectListCommand.setOptionValue("json", undefined)
    await projectListCommand.parseAsync(
      ["--organization", "acme", "--json"],
      { from: "user" }
    )

    expect(listProjects).toHaveBeenCalledWith({ slug: "acme" })
    expect(signedInToken).toHaveBeenCalledOnce()
    expect(createAuthenticated).toHaveBeenCalledOnce()
    expect(createAuthenticated).toHaveBeenCalledWith("test-token")
    expect(JSON.parse(stdout.join(""))).toEqual({ projects: [] })
    expect(stderr.join("")).toBe("")
  })

  it("shows stale validation clearly in human output", async () => {
    listProjects.mockResolvedValue({
      projects: [
        {
          id: "project-1",
          name: "Project",
          repositoryId: "repository-1",
          repositoryFullName: "acme/project",
          repositoryUrl: "https://github.com/acme/project",
          isPrivate: true,
          defaultBranch: "main",
          configurationPath: "config/deesse.json",
          status: "needs_revalidation",
          lastCheckedAt: null,
        },
      ],
    })
    projectListCommand.setOptionValue("json", undefined)
    await projectListCommand.parseAsync(["--organization", "acme", "--output", "text"], {
      from: "user",
    })

    expect(stdout.join("")).toContain("stale, needs revalidation")
    expect(stdout.join("")).toContain("never")
  })

  it("passes the organization and project ID to the scoped info procedure", async () => {
    getProject.mockResolvedValue({
      project: {
        id: "project-1",
        name: "Project",
        displayName: null,
        repositoryFullName: "acme/project",
        repositoryUrl: "https://github.com/acme/project",
        isPrivate: true,
        defaultBranch: "main",
        configurationPath: "deesse.json",
        status: "valid",
        lastCheckedAt: "2026-12-10T00:00:00.000Z",
        commitSha: "a".repeat(40),
        formatVersion: 1,
        pathCount: 2,
        aliasCount: 0,
      },
    })
    projectInfoCommand.setOptionValue("json", undefined)
    await projectInfoCommand.parseAsync(
      ["project-1", "--organization", "acme", "--json"],
      { from: "user" }
    )

    expect(getProject).toHaveBeenCalledWith({ slug: "acme", projectId: "project-1" })
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      project: {
        repositoryFullName: "acme/project",
        status: "valid",
      },
    })
  })

  it("reports an out-of-scope project as not found without exposing its organization", async () => {
    getProject.mockRejectedValue({ code: "PROJECT_NOT_FOUND" })
    projectInfoCommand.setOptionValue("json", undefined)
    await projectInfoCommand.parseAsync(
      ["foreign-project-id", "--organization", "acme", "--json"],
      { from: "user" }
    )

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      code: "not_found",
      message: "Project not found in this organization.",
    })
    expect(JSON.stringify(JSON.parse(stdout.join("")))).not.toContain("organizationB")
  })
})

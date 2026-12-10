import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  mockListRepositories,
  mockInspectConfiguration,
  mockImportRepository,
} = vi.hoisted(() => ({
  mockListRepositories: vi.fn(),
  mockInspectConfiguration: vi.fn(),
  mockImportRepository: vi.fn(),
}))

vi.mock("../../src/api/client.js", () => ({
  createAuthenticatedORPCClient: vi.fn(() => ({
    githubApp: {
      repositories: {
        list: mockListRepositories,
        inspectConfiguration: mockInspectConfiguration,
        import: mockImportRepository,
      },
    },
  })),
}))

vi.mock("../../src/commands/organization/shared.js", () => ({
  signedInToken: () => "tok_project_test",
}))

import { projectAddCommand } from "../../src/commands/project/add.js"

const repository = {
  id: 123,
  name: "storefront",
  fullName: "acme/storefront",
  isPrivate: true,
  description: null,
  htmlUrl: "https://github.com/acme/storefront",
  defaultBranch: "main",
}

describe("project add command", () => {
  let stdout: string[]
  let stderr: string[]
  let stdoutSpy: ReturnType<typeof vi.spyOn>
  let stderrSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    stdout = []
    stderr = []
    process.exitCode = undefined
    stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      stdout.push(chunk.toString())
      return true
    })
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      stderr.push(chunk.toString())
      return true
    })
    projectAddCommand.setOptionValue("output", undefined)
    projectAddCommand.setOptionValue("json", undefined)
    projectAddCommand.setOptionValue("verbose", undefined)
    projectAddCommand.setOptionValue("yes", undefined)
    mockListRepositories.mockReset().mockImplementation(async ({ page }) =>
      page === 1
        ? { totalCount: 31, page, perPage: 30, repositories: [] }
        : { totalCount: 31, page, perPage: 30, repositories: [repository] }
    )
    mockInspectConfiguration.mockReset().mockResolvedValue({
      repository: {
        id: repository.id,
        fullName: repository.fullName,
        defaultBranch: repository.defaultBranch,
      },
      commitSha: "a".repeat(40),
      configuration: {
        status: "valid",
        formatVersion: 1,
        pathCount: 3,
        aliasCount: 1,
      },
    })
    mockImportRepository.mockReset().mockResolvedValue({
      projectId: "project-id-1",
      alreadyImported: false,
    })
  })

  afterEach(() => {
    stdoutSpy.mockRestore()
    stderrSpy.mockRestore()
    process.exitCode = undefined
  })

  async function run(flags: string[] = []) {
    await projectAddCommand.parseAsync(
      [
        "--organization",
        "acme-workspace",
        "--repository",
        "acme/storefront",
        ...flags,
      ],
      { from: "user" }
    )
  }

  it("searches pages, previews the inspected SHA, and imports that same SHA", async () => {
    await run(["--yes", "--json"])

    expect(mockListRepositories).toHaveBeenNthCalledWith(1, {
      slug: "acme-workspace",
      page: 1,
    })
    expect(mockListRepositories).toHaveBeenNthCalledWith(2, {
      slug: "acme-workspace",
      page: 2,
    })
    expect(mockInspectConfiguration).toHaveBeenCalledWith({
      slug: "acme-workspace",
      repositoryId: repository.id,
      page: 2,
    })
    expect(mockImportRepository).toHaveBeenCalledWith({
      slug: "acme-workspace",
      repositoryId: repository.id,
      page: 2,
      expectedCommitSha: "a".repeat(40),
    })
    expect(JSON.parse(stdout.join(""))).toEqual({
      ok: true,
      projectId: "project-id-1",
      organization: "acme-workspace",
      repository: "acme/storefront",
      defaultBranch: "main",
      configurationPath: "deesse.json",
      commitSha: "a".repeat(40),
      alreadyImported: false,
    })
    expect(stderr.join("")).toContain("deesse.json (valid)")
    expect(stdout.join("") + stderr.join("")).not.toContain("tok_project_test")
  })

  it("preserves the server already-imported result", async () => {
    mockImportRepository.mockResolvedValue({
      projectId: "project-id-1",
      alreadyImported: true,
    })

    await run(["--yes", "--json"])

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      alreadyImported: true,
      projectId: "project-id-1",
    })
  })

  it("requires --yes in JSON mode and does not call import", async () => {
    await run(["--json"])

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      code: "invalid_arguments",
      message: expect.stringContaining("explicit confirmation"),
    })
    expect(mockImportRepository).not.toHaveBeenCalled()
    expect(stderr.join("")).not.toContain("Import this repository?")
  })

  it("requires --yes for non-interactive text output without prompting", async () => {
    await run(["--output", "text"])

    expect(stderr.join("")).toContain("explicit confirmation")
    expect(stderr.join("")).not.toContain("Import this repository?")
    expect(mockImportRepository).not.toHaveBeenCalled()
  })

  it("reports when the repository is outside this installation", async () => {
    mockListRepositories.mockResolvedValue({
      totalCount: 0,
      page: 1,
      perPage: 30,
      repositories: [],
    })

    await run(["--yes", "--json"])

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      message: expect.stringContaining(
        "was not found in the organization's GitHub App installation"
      ),
    })
    expect(mockInspectConfiguration).not.toHaveBeenCalled()
    expect(mockImportRepository).not.toHaveBeenCalled()
  })

  it("rejects an invalid inspected configuration before asking to import", async () => {
    mockInspectConfiguration.mockResolvedValue({
      repository: {
        id: repository.id,
        fullName: repository.fullName,
        defaultBranch: repository.defaultBranch,
      },
      commitSha: "a".repeat(40),
      configuration: { status: "invalid" },
    })

    await run(["--yes", "--json"])

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      message: expect.stringContaining("configuration is not valid"),
    })
    expect(mockImportRepository).not.toHaveBeenCalled()
  })

  it("stops when the configuration changed after inspection", async () => {
    mockImportRepository.mockRejectedValue({
      code: "GITHUB_PROJECT_CONFIG_CHANGED",
    })

    await run(["--yes", "--json"])

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      message: expect.stringContaining("changed after inspection"),
    })
  })
})

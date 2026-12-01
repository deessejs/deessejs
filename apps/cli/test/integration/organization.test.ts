import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { mockCreate, mockTemplateList, mockTemplateSubmit, spinnerEvents } =
  vi.hoisted(() => ({
    mockCreate: vi.fn(),
    mockTemplateList: vi.fn(),
    mockTemplateSubmit: vi.fn(),
    spinnerEvents: [] as string[],
  }))

vi.mock("ora", () => ({
  default: () => ({
    start() {
      spinnerEvents.push("start")
      return this
    },
    succeed() {
      spinnerEvents.push("success")
      return this
    },
    fail() {
      spinnerEvents.push("failure")
      return this
    },
  }),
}))

vi.mock("../../src/api/client.js", () => ({
  createAuthenticatedORPCClient: vi.fn(() => ({
    organization: {
      create: mockCreate,
      templates: {
        create: mockCreate,
        list: mockTemplateList,
        submit: mockTemplateSubmit,
      },
    },
  })),
}))

import { organizationCommand } from "../../src/commands/organization/index.js"
import {
  organizationErrorFromCode,
  completeBeforePrint,
} from "../../src/commands/organization/shared.js"

const originalHome = process.env.HOME
const originalUserProfile = process.env.USERPROFILE
const originalApiUrl = process.env.DEESSEJS_API_URL
let home: string
let stdoutWrites: string[]
let stdoutSpy: ReturnType<typeof vi.spyOn>
type ActiveOrganizationId = string | null
type FetchInput = string | URL | Request

function seedAuth(): void {
  const directory = join(home, ".deessejs")
  mkdirSync(directory, { recursive: true })
  writeFileSync(
    join(directory, "auth.json"),
    JSON.stringify({
      access_token: "tok_org_test",
      user: { id: "user_1", name: "Test User" },
      fetchedAt: new Date().toISOString(),
    })
  )
}

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

async function runCommand(args: string[]) {
  const resetOptions = (command: typeof organizationCommand): void => {
    command.setOptionValue("output", undefined)
    command.setOptionValue("json", undefined)
    command.setOptionValue("verbose", undefined)
    for (const child of command.commands)
      resetOptions(child as typeof organizationCommand)
  }
  resetOptions(organizationCommand)
  await organizationCommand.parseAsync(args, { from: "user" })
}

describe("organization commands", () => {
  it("rejects conflicting formats before opening an authenticated client", async () => {
    const { createAuthenticatedORPCClient } = await import("../../src/api/client.js")
    vi.mocked(createAuthenticatedORPCClient).mockClear()
    await expect(runCommand(["template", "list", "acme", "--json", "--output", "text"]))
      .rejects.toThrow("Conflicting output formats")
    expect(createAuthenticatedORPCClient).not.toHaveBeenCalled()
    expect(stdoutWrites).toEqual([])
    expect(spinnerEvents).toEqual([])
  })

  beforeEach(() => {
    home = join(tmpdir(), `cli-organization-${Date.now()}-${Math.random()}`)
    process.env.HOME = home
    process.env.USERPROFILE = home
    process.env.DEESSEJS_API_URL = "https://api.example.test"
    seedAuth()
    stdoutWrites = []
    stdoutSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation((chunk) => {
        stdoutWrites.push(chunk.toString())
        return true
      })
    mockCreate.mockReset()
    mockTemplateList.mockReset()
    mockTemplateSubmit.mockReset()
    spinnerEvents.length = 0
  })

  afterEach(() => {
    stdoutSpy.mockRestore()
    vi.unstubAllGlobals()
    process.env.HOME = originalHome
    process.env.USERPROFILE = originalUserProfile
    process.env.DEESSEJS_API_URL = originalApiUrl
    rmSync(home, { recursive: true, force: true })
  })

  it("lists an empty membership set using the signed-in bearer token", async () => {
    const requests: Array<{ url: URL; authorization: string | null }> = []
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: FetchInput, init?: RequestInit) => {
        const url = new URL(input.toString())
        requests.push({
          url,
          authorization: new Headers(init?.headers).get("authorization"),
        })
        return url.pathname.endsWith("/organization/list")
          ? response([])
          : response({ session: { activeOrganizationId: null } })
      })
    )

    await runCommand(["list"])

    expect(JSON.parse(stdoutWrites.join(""))).toEqual({
      organizations: [],
      activeOrganizationStatus: "unset",
    })
    expect(requests).toHaveLength(2)
    expect(requests.map((request) => request.url.pathname)).toEqual(
      expect.arrayContaining([
        "/api/v1/auth/organization/list",
        "/api/v1/auth/get-session",
      ])
    )
    expect(
      requests.every(
        (request) => request.authorization === "Bearer tok_org_test"
      )
    ).toBe(true)
  })

  it("marks the server-selected membership in list JSON and human output", async () => {
    const organizations = [
      { id: "org_1", name: "Acme Studio", slug: "acme", logo: null },
      { id: "org_2", name: "Other Studio", slug: "other", logo: null },
    ]
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: FetchInput) => {
        const url = new URL(input.toString())
        return url.pathname.endsWith("/organization/list")
          ? response(organizations)
          : response({ session: { activeOrganizationId: "org_2" } })
      })
    )

    await runCommand(["list", "--json"])

    expect(JSON.parse(stdoutWrites.join(""))).toEqual({
      organizations: [
        { ...organizations[0], active: false },
        { ...organizations[1], active: true },
      ],
      activeOrganizationStatus: "active",
    })

    stdoutWrites = []
    await runCommand(["list", "--verbose"])
    expect(stdoutWrites.join("")).toContain("Other Studio")
    expect(stdoutWrites.join("")).toContain("active")
    expect(stdoutWrites.join("")).toContain("yes")
  })

  it("selects an accessible organization on the server and does not persist a local slug", async () => {
    let activeOrganizationId: ActiveOrganizationId = null
    const requests: Array<{
      path: string
      method: string
      body: string | null
      authorization: string | null
    }> = []
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: FetchInput, init?: RequestInit) => {
        const url = new URL(input.toString())
        const method = init?.method ?? "GET"
        requests.push({
          path: url.pathname,
          method,
          body: typeof init?.body === "string" ? init.body : null,
          authorization: new Headers(init?.headers).get("authorization"),
        })
        if (url.pathname.endsWith("/organization/list")) {
          return response([
            { id: "org_1", name: "Acme Studio", slug: "acme", logo: null },
          ])
        }
        if (url.pathname.endsWith("/organization/set-active")) {
          activeOrganizationId = JSON.parse(String(init?.body)).organizationId
          return response({ success: true })
        }
        if (url.pathname.endsWith("/get-session")) {
          return response({ session: { activeOrganizationId } })
        }
        return response({}, 404)
      })
    )

    await runCommand(["use", "acme", "--json"])

    expect(JSON.parse(stdoutWrites.join(""))).toEqual({
      status: "active",
      organization: {
        id: "org_1",
        name: "Acme Studio",
        slug: "acme",
        logo: null,
      },
    })
    expect(requests).toEqual([
      {
        path: "/api/v1/auth/organization/list",
        method: "GET",
        body: null,
        authorization: "Bearer tok_org_test",
      },
      {
        path: "/api/v1/auth/organization/set-active",
        method: "POST",
        body: JSON.stringify({ organizationId: "org_1" }),
        authorization: "Bearer tok_org_test",
      },
      {
        path: "/api/v1/auth/get-session",
        method: "GET",
        body: null,
        authorization: "Bearer tok_org_test",
      },
    ])
    const stored = JSON.parse(
      readFileSync(join(home, ".deessejs", "auth.json"), "utf8")
    )
    expect(stored).not.toHaveProperty("activeOrganization")
    expect(stored).not.toHaveProperty("activeOrganizationSlug")
  })

  it("keeps unknown and non-member slugs indistinguishable and never sets them active", async () => {
    const fetchMock = vi.fn(async () => response([]))
    vi.stubGlobal("fetch", fetchMock)
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await expect(
        runCommand(["use", "secret-org", "--json"])
      ).rejects.toMatchObject({
        exitCode: 1,
      })
      expect(JSON.parse(stdoutWrites.join(""))).toMatchObject({
        ok: false,
        code: "organization_not_found",
        message: "Organization not found or you are not a member.",
      })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    } finally {
      exit.mockRestore()
    }
  })

  it("rejects unauthenticated organization selection before making a request", async () => {
    rmSync(join(home, ".deessejs", "auth.json"))
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await expect(runCommand(["use", "acme", "--json"])).rejects.toMatchObject(
        {
          exitCode: 1,
        }
      )
      expect(JSON.parse(stdoutWrites.join(""))).toMatchObject({
        ok: false,
        code: "auth_required",
      })
      expect(fetchMock).not.toHaveBeenCalled()
    } finally {
      exit.mockRestore()
    }
  })

  it("reports a Better Auth set-active refusal without disclosing hidden membership", async () => {
    const fetchMock = vi.fn(async (input: FetchInput) => {
      const url = new URL(input.toString())
      if (url.pathname.endsWith("/organization/list")) {
        return response([
          { id: "org_1", name: "Acme Studio", slug: "acme", logo: null },
        ])
      }
      return response({ code: "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION" }, 403)
    })
    vi.stubGlobal("fetch", fetchMock)
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await expect(runCommand(["use", "acme", "--json"])).rejects.toMatchObject(
        {
          exitCode: 1,
        }
      )
      expect(JSON.parse(stdoutWrites.join(""))).toMatchObject({
        code: "organization_not_found",
        message: "Organization not found or you are not a member.",
      })
    } finally {
      exit.mockRestore()
    }
  })

  it.each([
    [null, "unset"],
    ["org_1", "active"],
    ["org_stale", "stale"],
  ])("reports current selection state %s as %s", async (activeId, status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: FetchInput) => {
        const url = new URL(input.toString())
        if (url.pathname.endsWith("/organization/list")) {
          return response([
            { id: "org_1", name: "Acme Studio", slug: "acme", logo: null },
          ])
        }
        if (url.pathname.endsWith("/get-session")) {
          return response({ session: { activeOrganizationId: activeId } })
        }
        return response({ role: "owner" })
      })
    )

    await runCommand(["current", "--json"])

    const result = JSON.parse(stdoutWrites.join(""))
    expect(result.status).toBe(status)
    if (status === "active") {
      expect(result.organization).toMatchObject({
        id: "org_1",
        slug: "acme",
        role: "owner",
      })
      const log = vi.spyOn(console, "log").mockImplementation(() => undefined)
      try {
        await runCommand(["current", "--verbose"])
        expect(log.mock.calls.flat().join(" ")).toContain(
          "Active organization:"
        )
      } finally {
        log.mockRestore()
      }
    } else {
      expect(result).toEqual({ status })
    }
  })

  it("resolves info only through the caller's memberships and gets its role", async () => {
    const requests: URL[] = []
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: FetchInput) => {
        const url = new URL(input.toString())
        requests.push(url)
        if (url.pathname.endsWith("/organization/list")) {
          return response([
            {
              id: "org_1",
              name: "Acme Studio",
              slug: "acme-studio",
              logo: null,
            },
          ])
        }
        if (url.pathname.endsWith("/organization/get-active-member-role")) {
          return response({ role: "owner" })
        }
        return response({ error: "not_found" }, 404)
      })
    )

    await runCommand(["info", "acme-studio", "--json"])

    expect(JSON.parse(stdoutWrites.join(""))).toEqual({
      organization: {
        id: "org_1",
        name: "Acme Studio",
        slug: "acme-studio",
        logo: null,
        role: "owner",
      },
    })
    expect(requests.map((url) => url.pathname)).toEqual([
      "/api/v1/auth/organization/list",
      "/api/v1/auth/organization/get-active-member-role",
    ])
    expect(requests[1]?.searchParams.get("organizationId")).toBe("org_1")
  })

  it("reports an inaccessible role lookup without exposing the organization", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response({ message: "Forbidden" }, 403))
    )

    await expect(
      (await import("../../src/api/organizations.js")).getOrganizationRole(
        "org_private",
        "tok_org_test"
      )
    ).rejects.toMatchObject({ code: "organization_not_found" })
  })

  it("creates through the authenticated provisioning client with a proposed slug", async () => {
    mockCreate.mockResolvedValue({
      id: "org_new",
      name: "Acme Studio",
      slug: "acme-studio-2",
    })

    await runCommand(["create", "Acme Studio"])

    expect(mockCreate).toHaveBeenCalledWith({
      name: "Acme Studio",
      slug: "acme-studio",
    })
    expect(JSON.parse(stdoutWrites.join(""))).toEqual({
      organization: {
        id: "org_new",
        name: "Acme Studio",
        slug: "acme-studio-2",
      },
    })
  })

  it("prints one JSON error and exits nonzero when creation fails", async () => {
    mockCreate.mockRejectedValue(new Error("simulated API failure"))
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    const stderr: string[] = []
    const stderrSpy = vi
      .spyOn(process.stderr, "write")
      .mockImplementation((chunk) => {
        stderr.push(chunk.toString())
        return true
      })
    try {
      await expect(runCommand(["create", "Acme Studio"])).rejects.toMatchObject(
        { exitCode: 1 }
      )
      const parsed = JSON.parse(stdoutWrites.join(""))
      expect(parsed.ok).toBe(false)
      expect(parsed.code).toBe("internal")
      expect(stdoutWrites.join("").trim().split("\n").length).toBeGreaterThan(1)
      expect(stderr.join("")).toBe("")
    } finally {
      exit.mockRestore()
      stderrSpy.mockRestore()
    }
  })

  it("lists every owned template and shows publication and review states in JSON", async () => {
    mockTemplateList.mockResolvedValue({
      templates: [
        {
          id: "1",
          slug: "draft",
          name: "Draft",
          description: "",
          owner: "acme",
          repo: "draft",
          category: "saas",
          labels: [],
          license: "MIT",
          canonicalUrl: "https://github.com/acme/draft",
          repositoryName: "draft",
          stars: null,
          fetchedAt: new Date().toISOString(),
          currentlyPublished: false,
          publication: null,
        },
        {
          id: "2",
          slug: "pending",
          name: "Pending",
          description: "",
          owner: "acme",
          repo: "pending",
          category: "saas",
          labels: [],
          license: "MIT",
          canonicalUrl: "https://github.com/acme/pending",
          repositoryName: "pending",
          stars: 1,
          fetchedAt: new Date().toISOString(),
          currentlyPublished: false,
          publication: {
            reviewStatus: "pending",
            publicationState: "unpublished",
            submittedAt: new Date().toISOString(),
            reviewReason: null,
          },
        },
        {
          id: "3",
          slug: "live",
          name: "Live",
          description: "",
          owner: "acme",
          repo: "live",
          category: "saas",
          labels: [],
          license: "MIT",
          canonicalUrl: "https://github.com/acme/live",
          repositoryName: "live",
          stars: 2,
          fetchedAt: new Date().toISOString(),
          currentlyPublished: true,
          publication: {
            reviewStatus: "approved",
            publicationState: "current",
            submittedAt: new Date().toISOString(),
            reviewReason: null,
          },
        },
      ],
    })
    await runCommand(["template", "list", "acme", "--json"])
    const result = JSON.parse(stdoutWrites.join(""))
    expect(result.templates).toHaveLength(3)
    expect(
      result.templates.map(
        (item: { publication: { reviewStatus: string } | null }) =>
          item.publication?.reviewStatus ?? "none"
      )
    ).toEqual(["none", "pending", "approved"])
    expect(mockTemplateList).toHaveBeenCalledWith({ organizationSlug: "acme" })
  })

  it("prints human publication states and resolves info from the organization list", async () => {
    mockTemplateList.mockResolvedValue({
      templates: [
        {
          id: "3",
          slug: "live",
          name: "Live",
          description: "",
          owner: "acme",
          repo: "live",
          category: "saas",
          labels: [],
          license: "MIT",
          canonicalUrl: "https://github.com/acme/live",
          repositoryName: "live",
          stars: 2,
          fetchedAt: new Date().toISOString(),
          currentlyPublished: true,
          publication: {
            reviewStatus: "approved",
            publicationState: "current",
            submittedAt: new Date().toISOString(),
            reviewReason: null,
          },
        },
      ],
    })
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined)
    try {
      await runCommand(["template", "info", "acme", "live", "--verbose"])
      expect(log.mock.calls.flat().join(" ")).toContain(
        "Organization-owned template"
      )
      expect(log.mock.calls.flat().join(" ")).toContain(
        "Publication state: current"
      )
    } finally {
      log.mockRestore()
    }
  })

  it("uses JSON by default for organization listing requests", async () => {
    mockTemplateList.mockResolvedValue({
      templates: [{ id: "template_1", slug: "starter" }],
    })
    mockTemplateSubmit.mockResolvedValue({
      sourceCommit: "abc123",
      status: "pending",
    })
    const stderr: string[] = []
    const stderrSpy = vi
      .spyOn(process.stderr, "write")
      .mockImplementation((chunk) => {
        stderr.push(chunk.toString())
        return true
      })
    try {
      await runCommand([
        "template",
        "request-listing",
        "acme",
        "starter",
        "--confirm-distribution-rights",
      ])
      expect(JSON.parse(stdoutWrites.join(""))).toEqual({
        submission: { sourceCommit: "abc123", status: "pending" },
      })
      expect(stderr.join("")).toBe("")
    } finally {
      stderrSpy.mockRestore()
    }
  })

  it("uses human output for --verbose and JSON when --json overrides it", async () => {
    mockTemplateList.mockResolvedValue({
      templates: [{ id: "template_1", slug: "starter" }],
    })
    mockTemplateSubmit.mockResolvedValue({
      sourceCommit: "abc123",
      status: "pending",
    })
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined)
    try {
      await runCommand([
        "template",
        "request-listing",
        "acme",
        "starter",
        "--confirm-distribution-rights",
        "--verbose",
      ])
      expect(log.mock.calls.flat().join(" ")).toContain(
        "Catalog listing request submitted"
      )
      expect(stdoutWrites.join("")).toBe("")

      stdoutWrites = []
      log.mockClear()
      await runCommand([
        "template",
        "request-listing",
        "acme",
        "starter",
        "--confirm-distribution-rights",
        "--verbose",
        "--json",
      ])
      expect(JSON.parse(stdoutWrites.join(""))).toEqual({
        submission: { sourceCommit: "abc123", status: "pending" },
      })
      expect(log).not.toHaveBeenCalled()
    } finally {
      log.mockRestore()
    }
  })

  it("returns JSON errors and exits nonzero when listing requests fail", async () => {
    mockTemplateList.mockResolvedValue({
      templates: [{ id: "template_1", slug: "starter" }],
    })
    mockTemplateSubmit.mockRejectedValue(new Error("request rejected"))
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    const stderr: string[] = []
    const stderrSpy = vi
      .spyOn(process.stderr, "write")
      .mockImplementation((chunk) => {
        stderr.push(chunk.toString())
        return true
      })
    try {
      await expect(
        runCommand([
          "template",
          "request-listing",
          "acme",
          "starter",
          "--confirm-distribution-rights",
        ])
      ).rejects.toMatchObject({ exitCode: 1 })
      expect(JSON.parse(stdoutWrites.join(""))).toMatchObject({ ok: false })
      expect(stderr.join("")).toBe("")
    } finally {
      exit.mockRestore()
      stderrSpy.mockRestore()
    }
  })

  it("creates through the authenticated organization template procedure", async () => {
    mockCreate.mockResolvedValue({
      id: "new",
      slug: "starter",
      name: "Starter",
    })
    await runCommand([
      "template",
      "add",
      "acme",
      "--slug",
      "starter",
      "--name",
      "Starter",
      "--repository",
      "https://github.com/acme/starter",
      "--category",
      "saas",
      "--json",
    ])
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationSlug: "acme",
        slug: "starter",
        repositoryUrl: "https://github.com/acme/starter",
        category: "saas",
        labels: [],
      })
    )
    expect(JSON.parse(stdoutWrites.join("")).publication).toBe("unpublished")
  })

  it("maps template API failures and managing-role denial to actionable CLI errors", () => {
    expect(
      organizationErrorFromCode("TEMPLATE_SLUG_CONFLICT")?.message
    ).toContain("already has a template")
    expect(
      organizationErrorFromCode("TEMPLATE_GITHUB_SOURCE_INVALID")?.message
    ).toContain("public GitHub")
    expect(
      organizationErrorFromCode("TEMPLATE_GITHUB_FETCH_FAILED")?.code
    ).toBe("network_error")
    expect(organizationErrorFromCode("ORGANIZATION_ACCESS_DENIED")?.code).toBe(
      "organization_not_found"
    )
  })

  it("parses repeated labels when add options precede the organization slug", async () => {
    mockCreate.mockResolvedValue({
      id: "new",
      slug: "starter",
      name: "Starter",
    })
    await runCommand([
      "template",
      "add",
      "--slug",
      "starter",
      "--name",
      "Starter",
      "--repository",
      "https://github.com/acme/starter",
      "--category",
      "saas",
      "--label",
      "nextjs",
      "--label",
      "auth",
      "acme",
      "--json",
    ])
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationSlug: "acme",
        labels: ["nextjs", "auth"],
      })
    )
  })

  it("completes the spinner before printing human-readable output", () => {
    const events: string[] = []
    completeBeforePrint(
      () => events.push("spinner-success"),
      () => events.push("human-output")
    )
    expect(events).toEqual(["spinner-success", "human-output"])
  })
})

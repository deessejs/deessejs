import { resolve } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  readAuth,
  resolveTemplateSource,
  resolveManagedTemplateInstallationPlan,
  materializeTemplatePlan,
  resolveProjectConfig,
  getActiveOrganizationId,
  resolveTemplateInstallationPlan,
  detectPackageManager,
  spawn,
} = vi.hoisted(() => ({
  readAuth: vi.fn(
    () => ({ access_token: "org-token" }) as { access_token: string } | null
  ),
  getActiveOrganizationId: vi.fn(async () => "org_1"),
  resolveTemplateSource: vi.fn(),
  resolveManagedTemplateInstallationPlan: vi.fn(),
  resolveTemplateInstallationPlan: vi.fn(),
  materializeTemplatePlan: vi.fn(),
  resolveProjectConfig: vi.fn(),
  detectPackageManager: vi.fn(
    () => null as { pm: "pnpm" | "npm" | "yarn" | "bun" } | null
  ),
  spawn: vi.fn(async () => 0),
}))
vi.mock("../../src/lib/auth/store/store.js", () => ({ readAuth }))
vi.mock("../../src/utils/resolve-template.js", () => ({
  resolveTemplateSource,
}))
vi.mock("../../src/utils/template-plan.js", () => ({
  resolveManagedTemplateInstallationPlan,
  resolveTemplateInstallationPlan,
}))
vi.mock("../../src/api/organizations.js", () => ({ getActiveOrganizationId }))
vi.mock("../../src/utils/materialize.js", () => ({ materializeTemplatePlan }))
vi.mock("../../src/utils/project-config.js", () => ({ resolveProjectConfig }))
vi.mock("../../src/utils/detect-pm.js", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/utils/detect-pm.js")>()
  return { ...actual, detectPackageManager }
})
vi.mock("../../src/utils/spawn.js", () => ({ spawn }))
vi.mock("ora", () => ({
  default: () => ({
    start() {
      return this
    },
    succeed() {
      return this
    },
    fail() {
      return this
    },
  }),
}))

import { initCommand } from "../../src/commands/template/init.js"

describe("organization template init output", () => {
  let stdout: string[]
  let stderr: string[]
  let out: ReturnType<typeof vi.spyOn>
  let err: ReturnType<typeof vi.spyOn>
  let log: ReturnType<typeof vi.spyOn>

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
    log = vi.spyOn(console, "log").mockImplementation((...values) => {
      stdout.push(`${values.join(" ")}\n`)
    })
    initCommand.setOptionValue("output", undefined)
    initCommand.setOptionValue("json", undefined)
    initCommand.setOptionValue("verbose", undefined)
    initCommand.setOptionValue("organization", undefined)
    initCommand.setOptionValue("install", undefined)
    initCommand.setOptionValue("pm", undefined)
    initCommand.setOptionValue("dir", undefined)
    initCommand.setOptionValue("ref", undefined)
    initCommand.setOptionValue("force", undefined)
    process.exitCode = undefined
    const plan = { source: { revision: "abc123" }, files: [] }
    resolveManagedTemplateInstallationPlan
      .mockReset()
      .mockResolvedValue({ plan, requiresManaged: true })
    materializeTemplatePlan.mockReset().mockResolvedValue(undefined)
    resolveProjectConfig.mockReset().mockReturnValue({
      match: (handlers: { ok: (value: unknown) => unknown }) =>
        handlers.ok({ plan, generated: false }),
    })
    resolveTemplateSource.mockReset()
    detectPackageManager.mockReset().mockReturnValue(null)
    spawn.mockReset().mockResolvedValue(0)
    readAuth.mockReturnValue({ access_token: "org-token" })
    getActiveOrganizationId.mockReset().mockResolvedValue("org_1")
    resolveTemplateInstallationPlan.mockReset().mockResolvedValue(plan)
  })

  afterEach(() => {
    out.mockRestore()
    err.mockRestore()
    log.mockRestore()
    process.exitCode = undefined
  })

  async function run(flags: string[] = []) {
    await initCommand.parseAsync(
      ["starter", "--organization", "acme", "--no-install", ...flags],
      { from: "user" }
    )
  }

  async function runWithInstall(flags: string[] = []) {
    initCommand.setOptionValue("install", true)
    await initCommand.parseAsync(
      ["starter", "--organization", "acme", ...flags],
      { from: "user" }
    )
  }

  it("resolves the explicit organization scope and emits JSON by default", async () => {
    await run()
    expect(resolveTemplateSource).not.toHaveBeenCalled()
    expect(resolveManagedTemplateInstallationPlan).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "starter",
        organizationSlug: "acme",
        accessToken: "org-token",
      })
    )
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: true,
      slug: "starter",
      installed: false,
    })
    expect(stderr.join("")).toBe("")
    expect(process.exitCode ?? 0).toBe(0)
  })

  it("uses human output for --verbose and keeps JSON when --json overrides it", async () => {
    await run(["--verbose"])
    expect(stdout.join("")).toContain("Next steps")
    expect(stderr.join("")).toContain("Template source")

    stdout = []
    stderr = []
    log.mockClear()
    await run(["--verbose", "--json"])
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: true,
      slug: "starter",
    })
    expect(log).not.toHaveBeenCalled()
    expect(stderr.join("")).toContain("Template source")
  })

  it("keeps explicit JSON on stdout and verbose progress on stderr", async () => {
    await run(["--output", "json", "--verbose"])
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: true,
      installed: false,
    })
    expect(stderr.join("")).toContain("Template source")
  })

  it("returns a JSON error and nonzero exit for managed resolution failures", async () => {
    resolveManagedTemplateInstallationPlan.mockRejectedValue(
      new Error("managed resolver unavailable")
    )
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await expect(run()).resolves.toBeUndefined()
      expect(process.exitCode).toBe(1)
      expect(JSON.parse(stdout.join(""))).toMatchObject({
        ok: false,
        code: "internal",
      })
      expect(stderr.join("")).toBe("")
    } finally {
      exit.mockRestore()
    }
  })

  it("keeps anonymous free initialization working", async () => {
    readAuth.mockReturnValue(null)
    resolveTemplateSource.mockResolvedValue({
      template: { slug: "free", owner: "acme", repo: "free", access: "free" },
      directRepository: null,
    })
    await initCommand.parseAsync(["free", "--no-install"], { from: "user" })
    expect(resolveTemplateInstallationPlan).toHaveBeenCalledWith(
      "acme/free",
      undefined
    )
    expect(resolveManagedTemplateInstallationPlan).not.toHaveBeenCalled()
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: true,
      slug: "free",
    })
  })

  it("uses the signed-in session to resolve an entitled paid platform template", async () => {
    resolveTemplateSource.mockResolvedValue({
      template: {
        slug: "pro",
        owner: "acme",
        repo: "pro",
        requiresManaged: true,
      },
      directRepository: null,
    })
    await initCommand.parseAsync(["pro", "--no-install"], { from: "user" })
    expect(getActiveOrganizationId).toHaveBeenCalledWith("org-token")
    expect(resolveManagedTemplateInstallationPlan).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "pro", accessToken: "org-token" })
    )
    expect(JSON.parse(stdout.join(""))).toMatchObject({ ok: true, slug: "pro" })
  })

  it("reports a missing active organization before resolving a paid release", async () => {
    resolveTemplateSource.mockResolvedValue({
      template: {
        slug: "pro",
        owner: "acme",
        repo: "pro",
        requiresManaged: true,
      },
      directRepository: null,
    })
    getActiveOrganizationId.mockResolvedValue(null)
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await initCommand.parseAsync(["pro", "--no-install"], { from: "user" })
      expect(process.exitCode).toBe(1)
      expect(JSON.parse(stdout.join(""))).toMatchObject({
        ok: false,
        code: "template_invalid",
        hint: expect.stringContaining("active organization"),
      })
      expect(resolveManagedTemplateInstallationPlan).not.toHaveBeenCalled()
    } finally {
      exit.mockRestore()
    }
  })

  it("reports a missing assigned seat from the authoritative release resolver", async () => {
    resolveTemplateSource.mockResolvedValue({
      template: {
        slug: "pro",
        owner: "acme",
        repo: "pro",
        requiresManaged: true,
      },
      directRepository: null,
    })
    resolveManagedTemplateInstallationPlan.mockRejectedValue(
      new (await import("../../src/errors/index.js")).CliError(
        "template_invalid",
        "Paid template unavailable",
        "the active organization must have a Pro subscription and an assigned seat for your account"
      )
    )
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await initCommand.parseAsync(["pro", "--no-install"], { from: "user" })
      expect(process.exitCode).toBe(1)
      expect(JSON.parse(stdout.join(""))).toMatchObject({
        ok: false,
        code: "template_invalid",
        hint: expect.stringContaining("assigned seat"),
      })
    } finally {
      exit.mockRestore()
    }
  })

  it("reports an expired stored token instead of retrying anonymously", async () => {
    resolveTemplateSource.mockResolvedValue({
      template: {
        slug: "pro",
        owner: "acme",
        repo: "pro",
        requiresManaged: true,
      },
      directRepository: null,
    })
    getActiveOrganizationId.mockRejectedValue(
      new (await import("../../src/errors/index.js")).CliError(
        "auth_required",
        "Your CLI session has expired."
      )
    )
    const exit = vi.spyOn(process, "exit").mockImplementation(((
      code?: number
    ) => {
      throw Object.assign(new Error("exit"), { exitCode: code })
    }) as never)
    try {
      await initCommand.parseAsync(["pro", "--no-install"], { from: "user" })
      expect(process.exitCode).toBe(1)
      expect(JSON.parse(stdout.join(""))).toMatchObject({
        ok: false,
        code: "auth_required",
      })
      expect(resolveManagedTemplateInstallationPlan).not.toHaveBeenCalled()
    } finally {
      exit.mockRestore()
    }
  })

  it("rejects an invalid explicit package manager before resolving or detecting", async () => {
    await initCommand.parseAsync(
      ["starter", "--pm", "bunyan"],
      { from: "user" }
    )

    expect(process.exitCode).toBe(1)
    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      code: "invalid_package_manager",
      message: 'unsupported package manager "bunyan"',
      hint: "choose one of: npm, pnpm, yarn, bun",
    })
    expect(resolveTemplateSource).not.toHaveBeenCalled()
    expect(detectPackageManager).not.toHaveBeenCalled()
    expect(resolveTemplateInstallationPlan).not.toHaveBeenCalled()
    expect(materializeTemplatePlan).not.toHaveBeenCalled()
    expect(spawn).not.toHaveBeenCalled()
  })

  it.each(["npm", "pnpm", "yarn", "bun"] as const)(
    "honors the explicit %s package manager without detection",
    async (pm) => {
      await runWithInstall(["--pm", pm, "--verbose"])

      expect(spawn).toHaveBeenCalledWith(
        pm,
        ["install"],
        expect.objectContaining({ reject: false })
      )
      expect(detectPackageManager).not.toHaveBeenCalled()
    }
  )

  it("continues detecting the package manager when --pm is omitted", async () => {
    detectPackageManager.mockReturnValue({ pm: "pnpm" })

    await runWithInstall(["--verbose"])

    expect(detectPackageManager).toHaveBeenCalledOnce()
    expect(spawn).toHaveBeenCalledWith(
      "pnpm",
      ["install"],
      expect.objectContaining({ reject: false })
    )
  })

  describe("destination argument", () => {
    function mockCatalogTemplate() {
      resolveTemplateSource.mockResolvedValue({
        template: {
          slug: "starter",
          owner: "acme",
          repo: "starter",
          sourceType: "github",
          requiresManaged: false,
          community: false,
        },
        directRepository: null,
      })
    }

    async function runCatalog(args: string[]) {
      mockCatalogTemplate()
      await initCommand.parseAsync(
        ["starter", ...args, "--no-install", "--json"],
        {
          from: "user",
        }
      )
    }

    it("creates the project at the positional destination", async () => {
      await runCatalog(["my-app"])

      expect(materializeTemplatePlan).toHaveBeenCalledWith(
        expect.anything(),
        resolve(process.cwd(), "my-app"),
        { force: false }
      )
      expect(JSON.parse(stdout.join("")).dir).toBe(
        resolve(process.cwd(), "my-app")
      )
    })

    it("accepts . as the positional destination", async () => {
      await runCatalog(["."])

      expect(materializeTemplatePlan).toHaveBeenCalledWith(
        expect.anything(),
        process.cwd(),
        { force: false }
      )
    })

    it("keeps the template-slug folder when no destination is given", async () => {
      await runCatalog([])

      expect(materializeTemplatePlan).toHaveBeenCalledWith(
        expect.anything(),
        resolve(process.cwd(), "./starter"),
        { force: false }
      )
    })

    it("keeps --dir working as the legacy destination", async () => {
      await runCatalog(["--dir", "legacy-app"])

      expect(materializeTemplatePlan).toHaveBeenCalledWith(
        expect.anything(),
        resolve(process.cwd(), "legacy-app"),
        { force: false }
      )
    })

    it("accepts an identical positional destination and --dir", async () => {
      await runCatalog(["same-app", "--dir", "./same-app"])

      expect(materializeTemplatePlan).toHaveBeenCalledWith(
        expect.anything(),
        resolve(process.cwd(), "same-app"),
        { force: false }
      )
    })

    it("rejects conflicting destinations before resolving or writing", async () => {
      await runCatalog(["first-app", "--dir", "second-app"])

      expect(process.exitCode).toBeGreaterThan(0)
      expect(resolveTemplateSource).not.toHaveBeenCalled()
      expect(resolveTemplateInstallationPlan).not.toHaveBeenCalled()
      expect(materializeTemplatePlan).not.toHaveBeenCalled()
    })

    it("keeps --ref independent of the positional destination", async () => {
      await runCatalog(["my-app", "--ref", "v2"])

      expect(resolveTemplateInstallationPlan).toHaveBeenCalledWith(
        "acme/starter",
        "v2"
      )
    })
  })
})

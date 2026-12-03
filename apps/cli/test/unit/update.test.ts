import { mkdtempSync, mkdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  createUpdatePlan,
  runGlobalUpdate,
} from "../../src/commands/update/action.js"
import { updateCommand } from "../../src/commands/update.js"
import { detectCliInstallation } from "../../src/commands/update/installation.js"
import { fetchLatestStableCliVersion } from "../../src/commands/update/version.js"

const temporaryPaths: string[] = []
const makeDirectory = (path: string): string => {
  mkdirSync(path, { recursive: true })
  return path
}

afterEach(() => {
  for (const path of temporaryPaths.splice(0))
    rmSync(path, { recursive: true, force: true })
})

describe("update plan", () => {
  it("selects explicit persistent and manual actions", () => {
    expect(
      createUpdatePlan(
        { kind: "global", manager: "npm", globalRoot: "/global" },
        "3.0.0",
        "3.1.0"
      )
    ).toMatchObject({
      kind: "run-global-update",
      command: "npm",
      args: ["install", "-g", "@deessejs/cli@latest"],
    })
    expect(
      createUpdatePlan(
        { kind: "global", manager: "pnpm", globalRoot: "/global" },
        "3.0.0",
        "3.1.0"
      )
    ).toMatchObject({
      kind: "run-global-update",
      command: "pnpm",
      args: ["add", "-g", "@deessejs/cli@latest"],
    })
    expect(
      createUpdatePlan({ kind: "ephemeral", launcher: "npx" }, "3.0.0", "3.1.0")
    ).toMatchObject({
      kind: "show-manual-command",
      manualCommand: "npx @deessejs/cli@latest",
    })
    expect(
      createUpdatePlan(
        { kind: "ephemeral", launcher: "pnpm-dlx" },
        "3.0.0",
        "3.1.0"
      )
    ).toMatchObject({
      kind: "show-manual-command",
      manualCommand: "pnpm dlx @deessejs/cli@latest",
    })
    expect(
      createUpdatePlan({ kind: "unknown" }, "3.0.0", "3.1.0")
    ).toMatchObject({
      kind: "show-manual-command",
      manualCommand: "npm install -g @deessejs/cli@latest",
    })
  })

  it("reports an up-to-date result without probing an installation", async () => {
    const result = await runUpdateCommand("3.0.0")
    expect(result).toMatchObject({
      status: "up-to-date",
      currentVersion: "3.0.0",
      latestVersion: "3.0.0",
      updated: false,
    })
  })

  it.each([
    ["npm", ["install", "-g", "@deessejs/cli@latest"]],
    ["pnpm", ["add", "-g", "@deessejs/cli@latest"]],
  ] as const)(
    "uses expected %s update arguments",
    async (manager, expectedArgs) => {
      const runCommand = vi.fn(async () => ({ code: 0, signal: null }))
      const plan = createUpdatePlan(
        { kind: "global", manager, globalRoot: "/global" },
        "3.0.0",
        "3.1.0"
      )
      if (plan.kind !== "run-global-update")
        throw new Error("expected global update plan")
      const result = await runGlobalUpdate(plan, runCommand as never)
      expect(runCommand).toHaveBeenCalledWith(manager, expectedArgs, {
        stdio: "pipe",
      })
      expect(result.status).toBe("updated")
    }
  )

  it("returns a failed result when the package manager exits unsuccessfully", async () => {
    const plan = createUpdatePlan(
      { kind: "global", manager: "pnpm", globalRoot: "/global" },
      "3.0.0",
      "3.1.0"
    )
    if (plan.kind !== "run-global-update")
      throw new Error("expected global update plan")
    const result = await runGlobalUpdate(plan, async () => ({
      code: 2,
      signal: null,
    }))
    expect(result).toMatchObject({
      status: "update-failed",
      ok: false,
      code: "update_failed",
      manualCommand: "pnpm add -g @deessejs/cli@latest",
    })
  })

  it("shows manual guidance when the CLI runs through an ephemeral launcher", async () => {
    const result = await runUpdateCommand("3.1.0", true)
    expect(result).toMatchObject({
      status: "update-available",
      installation: "ephemeral",
      manualCommand: "npx @deessejs/cli@latest",
    })
  })
})

async function runUpdateCommand(latestVersion: string, ephemeral = false) {
  const previousVersion = process.env.CLI_PACKAGE_VERSION
  const previousUserAgent = process.env.npm_config_user_agent
  const previousExecutable = process.argv[1]
  const stdout: string[] = []
  process.env.CLI_PACKAGE_VERSION = "3.0.0"
  if (ephemeral) {
    process.env.npm_config_user_agent = "npm/11.0.0 node/v26.0.0"
    process.argv[1] = "/tmp/_npx/cli.js"
  }
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ version: latestVersion }), {
          status: 200,
        })
    )
  )
  const write = vi
    .spyOn(process.stdout, "write")
    .mockImplementation((chunk) => {
      stdout.push(chunk.toString())
      return true
    })
  updateCommand.setOptionValue("output", undefined)
  updateCommand.setOptionValue("json", undefined)
  updateCommand.setOptionValue("verbose", undefined)
  try {
    await updateCommand.parseAsync(["--json"], { from: "user" })
    return JSON.parse(stdout.join("")) as Record<string, unknown>
  } finally {
    write.mockRestore()
    vi.unstubAllGlobals()
    process.exitCode = undefined
    if (previousVersion === undefined) delete process.env.CLI_PACKAGE_VERSION
    else process.env.CLI_PACKAGE_VERSION = previousVersion
    if (previousUserAgent === undefined)
      delete process.env.npm_config_user_agent
    else process.env.npm_config_user_agent = previousUserAgent
    if (previousExecutable === undefined) delete process.argv[1]
    else process.argv[1] = previousExecutable
  }
}

describe("installation detection", () => {
  it.each([
    [
      "npm/11 node/v22",
      "/cache/_npx/abc/node_modules/@deessejs/cli/bin.js",
      "npx",
    ],
    [
      "pnpm/10 node/v22",
      "/cache/dlx/abc/node_modules/@deessejs/cli/bin.js",
      "pnpm-dlx",
    ],
  ] as const)(
    "recognizes ephemeral launcher context",
    async (userAgent, executablePath, launcher) => {
      const result = await detectCliInstallation({
        userAgent,
        executablePath,
        runCommand: vi.fn(),
      })
      expect(result).toEqual({ kind: "ephemeral", launcher })
    }
  )

  it("recognizes a matching global npm package root", async () => {
    const base = mkdtempSync(join(tmpdir(), "deessejs-update-"))
    temporaryPaths.push(base)
    const root = makeDirectory(join(base, "node_modules"))
    const packageRoot = makeDirectory(join(root, "@deessejs", "cli"))
    const result = await detectCliInstallation({
      packageRoot,
      executablePath: "/usr/bin/deessejs",
      userAgent: "",
      runCommand: async () => ({ code: 0, stdout: `${root}\n` }),
    })
    expect(result).toEqual({ kind: "global", manager: "npm", globalRoot: root })
  })
})

describe("stable npm version lookup", () => {
  it("distinguishes malformed metadata from registry/network errors", async () => {
    await expect(
      fetchLatestStableCliVersion(async () => new Response("{}"))
    ).rejects.toMatchObject({ code: "invalid_registry_response" })
    await expect(
      fetchLatestStableCliVersion(async () => new Response("", { status: 503 }))
    ).rejects.toMatchObject({ code: "registry_error" })
    await expect(
      fetchLatestStableCliVersion(async () => {
        throw new Error("offline")
      })
    ).rejects.toThrow("Could not reach the npm registry: offline")
  })
})

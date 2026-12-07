import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { fetchLatestStableCliVersion, readPackageVersion } = vi.hoisted(() => ({
  fetchLatestStableCliVersion: vi.fn(async () => "3.0.0"),
  readPackageVersion: vi.fn(() => "3.0.0"),
}))
vi.mock("../../src/commands/update/version.js", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../src/commands/update/version.js")
  >()),
  fetchLatestStableCliVersion,
}))
vi.mock("../../src/api/self-version.js", () => ({ readPackageVersion }))

import { updateCommand } from "../../src/commands/update.js"

describe("update output options", () => {
  let stdout: string
  let stdoutSpy: ReturnType<typeof vi.spyOn>
  let previousExitCode: number | undefined

  beforeEach(() => {
    for (const flag of ["output", "json", "verbose"])
      updateCommand.setOptionValue(flag, undefined)
    vi.clearAllMocks()
    stdout = ""
    previousExitCode = process.exitCode
    stdoutSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation((chunk) => {
        stdout += chunk.toString()
        return true
      })
  })

  afterEach(() => {
    stdoutSpy.mockRestore()
    process.exitCode = previousExitCode
  })

  it.each([
    {
      args: ["--output", "text"],
      expected: "@deessejs/cli is up to date (3.0.0).",
    },
    { args: ["--verbose", "--json"], expected: '"status": "up-to-date"' },
  ])("renders the selected format for $args", async ({ args, expected }) => {
    await updateCommand.parseAsync(args, { from: "user" })
    expect(stdout).toContain(expected)
  })

  it("rejects unsupported formats before checking or installing updates", async () => {
    await expect(
      updateCommand.parseAsync(["--output", "yaml"], { from: "user" })
    ).rejects.toThrow("Supported formats: json, text")
    expect(fetchLatestStableCliVersion).not.toHaveBeenCalled()
  })
})

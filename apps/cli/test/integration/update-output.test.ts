import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { executeUpdateCommand } from "../../src/commands/update/command.js"
import { updateCommand } from "../../src/commands/update.js"

vi.mock("../../src/commands/update/command.js", () => ({
  executeUpdateCommand: vi.fn(async () => ({
    status: "success",
    exitCode: 0,
    result: {
      status: "up-to-date",
      ok: true,
      currentVersion: "3.0.0",
      latestVersion: "3.0.0",
      channel: "latest",
      updated: false,
    },
  })),
  formatHumanResult: vi.fn(() => "CLI is up to date (3.0.0)."),
}))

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
    stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      stdout += chunk.toString()
      return true
    })
  })

  afterEach(() => {
    stdoutSpy.mockRestore()
    process.exitCode = previousExitCode
  })

  it.each([
    { args: ["--output", "text"], expected: "CLI is up to date (3.0.0)." },
    { args: ["--verbose", "--json"], expected: '"status": "up-to-date"' },
  ])("renders the selected format for $args", async ({ args, expected }) => {
    await updateCommand.parseAsync(args, { from: "user" })
    expect(stdout).toContain(expected)
  })

  it("rejects unsupported formats before checking or installing updates", async () => {
    await expect(
      updateCommand.parseAsync(["--output", "yaml"], { from: "user" })
    ).rejects.toThrow("Supported formats: json, text")
    expect(executeUpdateCommand).not.toHaveBeenCalled()
  })
})

import { beforeEach, describe, expect, it, vi } from "vitest"
import { executeUpdateCommand } from "../../src/commands/update/command.js"
import { updateCommand } from "../../src/commands/update.js"

vi.mock("../../src/commands/update/command.js", () => ({
  executeUpdateCommand: vi.fn(async () => 0),
}))

describe("update output options", () => {
  beforeEach(() => {
    for (const flag of ["output", "json", "verbose"])
      updateCommand.setOptionValue(flag, undefined)
    vi.clearAllMocks()
  })

  it.each([
    { args: ["--output", "text"], format: "text" },
    { args: ["--verbose", "--json"], format: "json" },
  ])("passes $format to the updater for $args", async ({ args, format }) => {
    await updateCommand.parseAsync(args, { from: "user" })
    expect(executeUpdateCommand).toHaveBeenCalledWith(format)
  })

  it("rejects unsupported formats before checking or installing updates", async () => {
    await expect(
      updateCommand.parseAsync(["--output", "yaml"], { from: "user" })
    ).rejects.toThrow("Supported formats: json, text")
    expect(executeUpdateCommand).not.toHaveBeenCalled()
  })
})

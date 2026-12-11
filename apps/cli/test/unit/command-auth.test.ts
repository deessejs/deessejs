import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { publicClient, authenticatedClient, mockCreateAuthenticated, mockSignedInToken } =
  vi.hoisted(() => ({
    publicClient: {},
    authenticatedClient: {},
    mockCreateAuthenticated: vi.fn(),
    mockSignedInToken: vi.fn(),
  }))

vi.mock("../../src/api/client.js", () => ({
  orpc: publicClient,
  createAuthenticatedORPCClient: mockCreateAuthenticated,
}))

vi.mock("../../src/commands/organization/shared.js", () => ({
  signedInToken: mockSignedInToken,
}))

import { makeCliError } from "../../src/errors/index.js"
import { command } from "../../src/lib/command.js"
import {
  commandOutput,
  json,
  success,
  text,
  type Outcome,
} from "../../src/output/lifecycle.js"

const output = commandOutput<Outcome<{ ok: true; value: string }>>({
  success: {
    json,
    text: ({ value }) => text(value),
  },
})

describe("command authentication context", () => {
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
    mockCreateAuthenticated.mockReset().mockReturnValue(authenticatedClient)
    mockSignedInToken.mockReset().mockReturnValue("secret-access-token")
  })

  afterEach(() => {
    stdoutSpy.mockRestore()
    stderrSpy.mockRestore()
    process.exitCode = undefined
  })

  it("keeps public commands free of token reads and API calls unless requested", async () => {
    const publicCommand = command({
      name: "public",
      output,
      handler: async (context) => {
        expect(context.orpc).toBe(publicClient)
        expect(context.verbose).toBe(false)
        expect(context.progress).toBeTypeOf("function")
        return success({ ok: true, value: "done" })
      },
    })

    await publicCommand.parseAsync(["--json"], { from: "user" })

    expect(mockSignedInToken).not.toHaveBeenCalled()
    expect(mockCreateAuthenticated).not.toHaveBeenCalled()
    expect(stdout.join("") + stderr.join("")).not.toContain(
      "secret-access-token"
    )
  })

  it("lazily creates one authenticated client and keeps the token out of output", async () => {
    const protectedCommand = command({
      name: "protected",
      output,
      authRequired: true,
      handler: async (context) => {
        expect(context.orpc).toBe(authenticatedClient)
        expect(context.orpc).toBe(authenticatedClient)
        return success({ ok: true, value: "done" })
      },
    })

    await protectedCommand.parseAsync(["--json"], { from: "user" })

    expect(mockSignedInToken).toHaveBeenCalledOnce()
    expect(mockCreateAuthenticated).toHaveBeenCalledOnce()
    expect(mockCreateAuthenticated).toHaveBeenCalledWith("secret-access-token")
    expect(stdout.join("") + stderr.join("")).not.toContain(
      "secret-access-token"
    )
  })

  it("preserves the auth-required error without creating a client or leaking secrets", async () => {
    mockSignedInToken.mockImplementation(() => {
      throw makeCliError(
        "auth_required",
        "This command requires an active CLI session.",
        "Run `deessejs auth login` to sign in."
      )
    })
    const protectedCommand = command({
      name: "protected",
      output,
      authRequired: true,
      handler: async (context) => {
        expect(context.orpc).toBeDefined()
        return success({ ok: true, value: "unreachable" })
      },
    })

    await protectedCommand.parseAsync(["--json"], { from: "user" })

    expect(JSON.parse(stdout.join(""))).toMatchObject({
      ok: false,
      code: "auth_required",
    })
    expect(mockCreateAuthenticated).not.toHaveBeenCalled()
    expect(stdout.join("") + stderr.join("")).not.toContain(
      "secret-access-token"
    )
  })

  it("does not resolve credentials when Commander handles help", async () => {
    const protectedCommand = command({
      name: "protected",
      output,
      authRequired: true,
      handler: async () => success({ ok: true, value: "unreachable" }),
    }).exitOverride()

    await expect(
      protectedCommand.parseAsync(["--help"], { from: "user" })
    ).rejects.toMatchObject({ code: "commander.helpDisplayed" })

    expect(mockSignedInToken).not.toHaveBeenCalled()
    expect(mockCreateAuthenticated).not.toHaveBeenCalled()
    expect(stdout.join("") + stderr.join("")).not.toContain(
      "secret-access-token"
    )
  })
})

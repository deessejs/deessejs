import { describe, it, expect } from "vitest"
import {
  makeCliError,
  isCliError,
  exitCode,
  installFailed,
  internal,
  networkError,
  notFound,
  parseError,
  targetExists,
} from "../../src/errors/index.js"

describe("CliError", () => {
  it("constructor sets code, message, and hint", () => {
    const err = makeCliError("internal", "boom", "try this")
    expect(isCliError(err)).toBe(true)
    expect(err.fields.code).toBe("internal")
    expect(err.message).toBe("boom")
    expect(err.fields.hint).toBe("try this")
  })

  it("constructor accepts missing hint", () => {
    const err = makeCliError("internal", "boom")
    expect(err.fields.hint).toBeUndefined()
  })

  it("exitCode() returns 1", () => {
    expect(exitCode()).toBe(1)
  })

  it("carries the shared descriptor and public CLI projection", () => {
    const err = makeCliError("network_error", "offline", "retry later")
    expect(err.fields.failure).toMatchObject({
      id: "cli.network_error",
      category: "bad-request",
      safeMessage: "offline",
      legacyCli: { code: "network_error", hint: "retry later" },
    })
    expect(isCliError(err)).toBe(true)
  })
})

describe("error factories", () => {
  it("notFound includes available slugs in hint", () => {
    const err = notFound("foo", ["bar", "baz"])
    expect(err.fields.code).toBe("not_found")
    expect(err.message).toContain("foo")
    expect(err.fields.hint).toContain("bar")
    expect(err.fields.hint).toContain("baz")
  })

  it("targetExists hints at --force", () => {
    const err = targetExists("/tmp/foo")
    expect(err.fields.code).toBe("target_exists")
    expect(err.message).toContain("/tmp/foo")
    expect(err.fields.hint).toContain("--force")
  })

  it("each factory returns the expected code", () => {
    expect(networkError("x").fields.code).toBe("network_error")
    expect(installFailed("pnpm", 1, "project").fields.code).toBe("install_failed")
    expect(installFailed("pnpm", 1, "project").fields.hint).toContain(
      'Run "pnpm install" from "project"'
    )
    expect(parseError("x").fields.code).toBe("parse_error")
    expect(internal("x").fields.code).toBe("internal")
  })
})

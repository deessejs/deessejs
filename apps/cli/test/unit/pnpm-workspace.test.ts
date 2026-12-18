import { describe, expect, it } from "vitest"
import {
  isWorkspacePackagePath,
  parsePnpmWorkspacePatterns,
} from "../../src/utils/pnpm-workspace.js"

describe("pnpm workspace app selection", () => {
  it("reads quoted workspace patterns and applies exclusions", () => {
    const patterns = parsePnpmWorkspacePatterns(`packages: # workspace packages\n  - 'apps/*'\n  - "packages/*" # package workspaces\n  - '!apps/internal-*'\n`)
    const workspace = {
      includes: patterns.filter((pattern) => !pattern.startsWith("!")),
      excludes: patterns.filter((pattern) => pattern.startsWith("!")).map((pattern) => pattern.slice(1)),
    }
    expect(isWorkspacePackagePath(workspace, "apps/docs")).toBe(true)
    expect(isWorkspacePackagePath(workspace, "apps/internal-docs")).toBe(false)
    expect(isWorkspacePackagePath(workspace, "examples/docs/apps/web")).toBe(false)
  })

  it("fails closed for missing or unsupported packages syntax", () => {
    expect(() => parsePnpmWorkspacePatterns("catalog:\n  react: ^19.0.0\n")).toThrow("no packages field")
    expect(() => parsePnpmWorkspacePatterns("packages: apps/*\n")).toThrow("must be a list")
  })
})

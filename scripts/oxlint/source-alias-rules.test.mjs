import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { join, relative, resolve } from "node:path"
import { describe, it } from "node:test"
import { REPO_ROOT } from "./source-alias.mjs"

const RULE_CODE = "source-alias(no-relative-source-import)"

const violations = `import a from "./a"
import type { T } from "./t"
export * from "../lib/b"
export { c } from "./c"
export const d = await import("../lib/d")
vi.mock("./e")
export type M = import("../lib/m").M
export type U = typeof import("./u")
`

const exportTypeViolations = `export type * from "../lib/t"
export type { X } from "./x"
export type { Y } from "./y"
export type * as Z from "./z"
`

const astCoverage = `
import "./side-effect"
import value from "./value" with { type: "json" }
export * from "./all"
export { value } from "./named"
export type { Shape } from "./type-export"
export type Shape2 = import("./import-type").Shape2
type Shape3 = typeof import("./typeof-import")
const loaded = await import("./dynamic")
vi.mock("./mock")
vi.doMock("./do-mock")
vi.unmock("./unmock")
vi.doUnmock("./do-unmock")
vi.importActual("./actual")
vi.importMock("./import-mock")
const message = "import fake from './string'"
// import fake from "./comment"
`

const valid = `import a from "@/lib/a"
type V = import("@/lib/v").V
import type { T } from "@/lib/t"
import { button } from "@workspace/ui/button"
import react from "react"
import "./styles.css"
import { y } from "../../../../packages/ui/src/y"
`

const outsideSourceRoot = `import a from "../../src/lib/a"
`

const notAliasWorkspace = `import a from "./a"
`

const appRootViolation = `import b from "../lib/b"
`

// Each fixture file lints on its own, so the expected count is the number of
// relative module specifiers the rule must reject in that file.
const fixtures = [
  {
    parent: "apps/web/src",
    file: "violations.ts",
    source: violations,
    expected: 8,
  },
  { parent: "apps/web/src", file: "valid.ts", source: valid, expected: 0 },
  {
    parent: "apps/web/tests",
    file: "outside.ts",
    source: outsideSourceRoot,
    expected: 0,
  },
  {
    parent: "examples/next-shadcn-monorepo/apps/web/src",
    file: "example.ts",
    source: notAliasWorkspace,
    expected: 0,
  },
  {
    parent: "apps/app",
    file: "root.ts",
    source: appRootViolation,
    expected: 1,
  },
  {
    parent: "apps/ui/src",
    file: "index.ts",
    source: violations,
    expected: 8,
  },
  {
    parent: "apps/web/src",
    file: "export-type.ts",
    source: exportTypeViolations,
    expected: 4,
  },
  {
    parent: "packages/api/src",
    file: "ast-coverage.ts",
    source: astCoverage,
    expected: 14,
  },
]

describe("source alias rule", () => {
  it("rejects relative source imports and allows the valid forms", async () => {
    const directories = []
    try {
      const files = []
      for (const fixture of fixtures) {
        const parent = join(REPO_ROOT, fixture.parent)
        const directory = await mkdtemp(join(parent, ".source-alias-rule-"))
        directories.push(directory)
        const file = join(directory, fixture.file)
        await mkdir(directory, { recursive: true })
        await writeFile(file, fixture.source)
        files.push({ ...fixture, file })
      }

      const oxlint = join(REPO_ROOT, "node_modules/.bin/oxlint")
      const result = spawnSync(
        oxlint,
        [
          "--config",
          ".oxlintrc.json",
          "--format",
          "json",
          "--threads=1",
          ...files.map(({ file }) => relative(REPO_ROOT, file)),
        ],
        { cwd: REPO_ROOT, encoding: "utf8" }
      )
      assert.equal(result.error, undefined, result.error?.message)
      const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
      const aliasDiagnostics = diagnostics.filter(
        (diagnostic) => diagnostic.code === RULE_CODE
      )

      for (const { file, expected } of files) {
        const reported = aliasDiagnostics.filter(
          (diagnostic) => resolve(REPO_ROOT, diagnostic.filename) === file
        )
        assert.equal(
          reported.length,
          expected,
          `${relative(REPO_ROOT, file)}: ${result.stdout}`
        )
        for (const diagnostic of reported) {
          assert.match(diagnostic.message, /through the local source alias/)
        }
      }
    } finally {
      await Promise.all(
        directories.map((directory) =>
          rm(directory, { recursive: true, force: true })
        )
      )
    }
  })
})

import assert from "node:assert/strict"
import { mkdir, rm, writeFile } from "node:fs/promises"
import { spawnSync } from "node:child_process"
import { describe, it } from "node:test"
import { fileURLToPath } from "node:url"
import { join, dirname } from "node:path"
import project from "./project-type-rules.mjs"

const root = fileURLToPath(new URL("../..", import.meta.url))
const fixtureRoot = `apps/no-dynamic-import-fixture-${process.pid}`
const rejected = "Runtime dynamic import() is not allowed in application and package source"

function lint(relativePath, source) {
  return { relativePath, source }
}

async function run(fixtures) {
  for (const fixture of fixtures) {
    const path = join(root, fixture.relativePath)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, fixture.source)
  }
  try {
    const result = spawnSync(
      "pnpm",
      [
        "exec",
        "oxlint",
        "--config",
        ".oxlintrc.json",
        ...fixtures.map((fixture) => fixture.relativePath),
      ],
      { cwd: root, encoding: "utf8" }
    )
    return { status: result.status, output: `${result.stdout}${result.stderr}` }
  } finally {
    await Promise.all([
      rm(join(root, fixtureRoot), { recursive: true, force: true }),
      rm(join(root, `packages/no-dynamic-import-fixture-${process.pid}`), {
        recursive: true,
        force: true,
      }),
    ])
  }
}

function cliLoaderNode({
  filename = "/repo/apps/deesse-drizzle-adapter/src/cli.ts",
  functionName = "loadContributions",
  variableName = "pluginModule",
  calleeName = "pathToFileURL",
  argumentName = "modulePath",
  parentType = "Program",
} = {}) {
  const reports = []
  const context = {
    filename,
    report: (report) => reports.push(report),
  }
  const visitor = project.rules["no-runtime-dynamic-import"].create(context)
  const node = {
    type: "ImportExpression",
    source: {
      type: "MemberExpression",
      computed: false,
      property: { type: "Identifier", name: "href" },
      object: {
        type: "CallExpression",
        callee: { type: "Identifier", name: calleeName },
        arguments: [{ type: "Identifier", name: argumentName }],
      },
    },
  }
  const awaited = { type: "AwaitExpression", argument: node, parent: null }
  const declaration = {
    type: "VariableDeclarator",
    id: { type: "Identifier", name: variableName },
    init: awaited,
    parent: null,
  }
  const variableDeclaration = {
    type: "VariableDeclaration",
    declarations: [declaration],
  }
  const block = {
    type: "BlockStatement",
    body: [{}, {}, variableDeclaration],
  }
  const fn = {
    type: "FunctionDeclaration",
    id: { type: "Identifier", name: functionName },
    body: block,
    parent: { type: parentType },
  }
  node.parent = awaited
  awaited.parent = declaration
  declaration.parent = variableDeclaration
  variableDeclaration.parent = block
  block.parent = fn
  visitor.ImportExpression(node)
  return reports
}

describe("no runtime dynamic import in first-party source", () => {
  it("rejects a runtime import() in first-party source", async () => {
    const fixture = lint(
      `${fixtureRoot}/src/dynamic.ts`,
      'export async function load() {\n  return await import("node:path")\n}\n'
    )
    const result = await run([fixture])
    assert.notEqual(result.status, 0)
    assert.ok(result.output.includes(rejected), result.output)
  })

  it("rejects unrelated imports and loader lookalikes in app and package source", async () => {
    const appFixture = lint(
      `${fixtureRoot}/src/cli-lookalike.ts`,
      "async function loadContributions() {\n  const pluginModule = await import(pathToFileURL(modulePath).href)\n  return pluginModule\n}\n"
    )
    const packageFixture = lint(
      `packages/no-dynamic-import-fixture-${process.pid}/src/loader.ts`,
      "export const load = (modulePath) => import (modulePath)\n"
    )
    const result = await run([appFixture, packageFixture])
    assert.notEqual(result.status, 0)
    assert.ok(result.output.includes(rejected), result.output)
  })

  it("permits only the caller-supplied CLI module loader node", async () => {
    const result = spawnSync(
      "pnpm",
      [
        "exec",
        "oxlint",
        "--config",
        ".oxlintrc.json",
        "apps/deesse-drizzle-adapter/src/cli.ts",
      ],
      { cwd: root, encoding: "utf8" }
    )
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)

    assert.equal(cliLoaderNode().length, 0)
    assert.equal(cliLoaderNode({ functionName: "anotherLoader" }).length, 1)
    assert.equal(cliLoaderNode({ variableName: "loaded" }).length, 1)
    assert.equal(cliLoaderNode({ calleeName: "otherUrlHelper" }).length, 1)
    assert.equal(cliLoaderNode({ argumentName: "otherPath" }).length, 1)
    assert.equal(
      cliLoaderNode({ filename: "/repo/apps/app/src/cli.ts" }).length,
      1
    )
    assert.equal(cliLoaderNode({ parentType: "BlockStatement" }).length, 1)
  })

  it("reports an unrelated import() in the CLI loader file and admits only the loader", async () => {
    const fixture = lint(
      `${fixtureRoot}/src/apps/deesse-drizzle-adapter/src/cli.ts`,
      [
        'import { pathToFileURL } from "node:url"',
        "async function loadContributions(modulePath: string) {",
        '  const unrelated = await import("node:path")',
        '  const label = "cli"',
        "  const pluginModule = await import(pathToFileURL(modulePath).href)",
        "  return [unrelated, label, pluginModule]",
        "}",
        "",
      ].join("\n")
    )
    const result = await run([fixture])
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /cli\.ts:3:/, result.output)
    assert.doesNotMatch(result.output, /cli\.ts:5:/, result.output)
    assert.equal(result.output.split(rejected).length - 1, 1, result.output)
  })

  it("allows a static import", async () => {
    const fixture = lint(
      `${fixtureRoot}/src/static.ts`,
      'import { join } from "node:path"\nexport const joined = join("a", "b")\n'
    )
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("allows an import type declaration", async () => {
    const fixture = lint(
      `${fixtureRoot}/src/type-only.ts`,
      'import type { ParsedPath } from "node:path"\nexport type Parsed = ParsedPath\n'
    )
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("allows an import() type position", async () => {
    const fixture = lint(
      `${fixtureRoot}/src/type-position.ts`,
      'export type Parsed = import("node:path").ParsedPath\n'
    )
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("does not apply the rule to test files", async () => {
    const fixture = lint(
      `${fixtureRoot}/tests/dynamic.test.ts`,
      [
        'import assert from "node:assert/strict"',
        'import { it } from "node:test"',
        "",
        'it("loads a builtin module at runtime", async () => {',
        '  const path = await import("node:path")',
        '  assert.equal(typeof path.join, "function")',
        "})",
        "",
      ].join("\n")
    )
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })
})

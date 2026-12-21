import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { basename, dirname, join, relative } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, it } from "node:test"
import plugin from "./project-type-rules.mjs"

function lint(file) {
  const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
  return spawnSync(
    oxlint,
    ["--config", ".oxlintrc.json", "--format", "json", file],
    { cwd: process.cwd(), encoding: "utf8" }
  )
}

function effectRule(filename, scope) {
  const reports = []
  const visitor = plugin.rules["no-raw-react-effects"].create({
    filename,
    sourceCode: { getScope: () => scope },
    report: (report) => reports.push(report),
  })
  return { visitor, reports }
}

function anchorRule(filename) {
  const reports = []
  const visitor = plugin.rules["no-raw-jsx-anchor"].create({
    filename,
    report: (report) => reports.push(report),
  })
  return { visitor, reports }
}

function binding(name, definition) {
  return { set: new Map([[name, { defs: [definition] }]]), upper: null }
}

function callIdentifier(name) {
  return { type: "CallExpression", callee: { type: "Identifier", name } }
}

function lintFiles(files) {
  const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
  return spawnSync(
    oxlint,
    ["--config", ".oxlintrc.json", "--format", "json", "--threads=1", ...files],
    { cwd: process.cwd(), encoding: "utf8" }
  )
}

async function writeLintFixture(file, source) {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, source)
}

describe("project React effect rules", () => {
  it("rejects raw anchors in Next.js apps and leaves email anchors allowed", async () => {
    const appDirectory = await mkdtemp(
      join(process.cwd(), "apps/app/components/.raw-anchor-rule-")
    )
    const emailDirectory = await mkdtemp(
      join(process.cwd(), "packages/email/src/.raw-anchor-rule-")
    )
    const appFile = join(appDirectory, "fixture.tsx")
    const emailFile = join(emailDirectory, "fixture.tsx")
    try {
      await writeFile(
        appFile,
        'export const Fixture = () => <a href="/">Home</a>\n'
      )
      await writeFile(
        emailFile,
        'export const Fixture = () => <a href="https://example.com">Open</a>\n'
      )
      const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
      const lint = (file) =>
        spawnSync(
          oxlint,
          ["--config", ".oxlintrc.json", "--format", "json", file],
          { cwd: process.cwd(), encoding: "utf8" }
        )
      const appResult = lint(appFile)
      assert.equal(appResult.error, undefined, appResult.error?.message)
      assert.notEqual(appResult.status, 0)
      const appDiagnostics = JSON.parse(appResult.stdout).diagnostics ?? []
      assert.equal(
        appDiagnostics.filter(
          (diagnostic) => diagnostic.code === "project(no-raw-jsx-anchor)"
        ).length,
        1,
        appResult.stderr || appResult.stdout
      )

      const emailResult = lint(emailFile)
      assert.equal(emailResult.error, undefined, emailResult.error?.message)
      assert.equal(
        emailResult.status,
        0,
        emailResult.stderr || emailResult.stdout
      )
      assert.equal(
        (JSON.parse(emailResult.stdout).diagnostics ?? []).filter(
          (diagnostic) => diagnostic.code === "project(no-raw-jsx-anchor)"
        ).length,
        0
      )
    } finally {
      await Promise.all([
        rm(appDirectory, { recursive: true, force: true }),
        rm(emailDirectory, { recursive: true, force: true }),
      ])
    }
  })

  it("allows raw anchors only in content renderers and for the mailto handoff", () => {
    const node = {
      type: "JSXOpeningElement",
      name: { type: "JSXIdentifier", name: "a" },
      attributes: [
        {
          type: "JSXAttribute",
          name: { type: "JSXIdentifier", name: "href" },
          value: { type: "Literal", value: "mailto:team@example.com" },
        },
      ],
    }
    const readme = anchorRule(
      "/repo/apps/web/src/components/templates/template-readme.tsx"
    )
    assert.equal(Object.keys(readme.visitor).length, 0)

    const mailto = anchorRule(
      "/repo/apps/web/src/app/(marketing)/customers/page.tsx"
    )
    mailto.visitor.JSXOpeningElement(node)
    assert.equal(mailto.reports.length, 0)

    const otherFileMailto = anchorRule(
      "/repo/apps/web/src/components/contact.tsx"
    )
    otherFileMailto.visitor.JSXOpeningElement(node)
    assert.equal(otherFileMailto.reports.length, 1)
  })

  it("requires project hooks that call hooks to live in the app hook directory", () => {
    const reports = []
    const visitor = plugin.rules["hooks-location"].create({
      filename: "/repo/apps/web/src/components/card.tsx",
      report: (report) => reports.push(report),
    })
    visitor.FunctionDeclaration({
      type: "FunctionDeclaration",
      id: { name: "useCardState" },
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "useState" },
            },
          },
        ],
      },
    })
    assert.equal(reports.length, 1)

    const allowed = plugin.rules["hooks-location"].create({
      filename: "/repo/apps/web/src/hooks/use-card-state.ts",
      report: (report) => reports.push(report),
    })
    assert.equal(Object.keys(allowed).length, 0)
    assert.equal(reports.length, 1)

    const dashboardAllowed = plugin.rules["hooks-location"].create({
      filename: "/repo/apps/app/hooks/use-card-state.ts",
      report: (report) => reports.push(report),
    })
    assert.equal(Object.keys(dashboardAllowed).length, 0)

    const wrongWebPath = plugin.rules["hooks-location"].create({
      filename: "/repo/apps/web/hooks/use-card-state.ts",
      report: (report) => reports.push(report),
    })
    assert.equal(typeof wrongWebPath.FunctionDeclaration, "function")
  })

  it("rejects named React effect imports", () => {
    const scope = binding("useEffect", {
      node: { type: "ImportSpecifier", imported: { name: "useEffect" } },
      parent: { source: { value: "react" } },
    })
    const { visitor, reports } = effectRule(
      "/repo/apps/web/src/components/card.tsx",
      scope
    )
    visitor.CallExpression(callIdentifier("useEffect"))
    assert.equal(reports.length, 1)
  })

  it("recognizes aliased named imports", () => {
    const scope = binding("effect", {
      node: { type: "ImportSpecifier", imported: { name: "useEffect" } },
      parent: { source: { value: "react" } },
    })
    const { visitor, reports } = effectRule(
      "/repo/apps/app/components/card.tsx",
      scope
    )
    visitor.CallExpression(callIdentifier("effect"))
    assert.equal(reports.length, 1)
  })

  it("recognizes a local alias of a namespace effect member", () => {
    const react = {
      defs: [
        {
          node: { type: "ImportNamespaceSpecifier" },
          parent: { source: { value: "react" } },
        },
      ],
    }
    const scope = { set: new Map([["React", react]]), upper: null }
    const init = {
      type: "MemberExpression",
      computed: false,
      object: { type: "Identifier", name: "React" },
      property: { type: "Identifier", name: "useEffect" },
    }
    const alias = {
      defs: [{ node: { type: "VariableDeclarator", init } }],
      scope,
    }
    scope.set.set("effect", alias)
    const { visitor, reports } = effectRule(
      "/repo/apps/web/src/components/card.tsx",
      scope
    )
    visitor.CallExpression(callIdentifier("effect"))
    assert.equal(reports.length, 1)
  })

  it("recognizes default React imports and static computed effect members", () => {
    const scope = binding("React", {
      node: { type: "ImportDefaultSpecifier" },
      parent: { source: { value: "react" } },
    })
    const { visitor, reports } = effectRule(
      "/repo/apps/web/src/components/card.tsx",
      scope
    )
    visitor.CallExpression({
      type: "CallExpression",
      callee: {
        type: "MemberExpression",
        computed: true,
        object: { type: "Identifier", name: "React" },
        property: { type: "Literal", value: "useLayoutEffect" },
      },
    })
    assert.equal(reports.length, 1)
  })

  it("checks imported aliases and static member indirections with the Oxlint parser", async () => {
    const directory = await mkdtemp(
      join(process.cwd(), "apps/web/src/components/.react-effect-rule-")
    )
    const file = join(directory, "fixture.tsx")
    try {
      await writeFile(
        file,
        `import React from "react"\nimport * as R from "react"\nimport { useEffect as namedEffect } from "react"\nconst firstAlias = React.useEffect\nconst secondAlias = firstAlias\nfunction sample() { secondAlias(() => {}); namedEffect(() => {}); R["useLayoutEffect"](() => {}) }\nfunction shadowed(React: { useEffect: (fn: () => void) => void }) { React.useEffect(() => {}) }\n`
      )
      const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
      const result = spawnSync(
        oxlint,
        ["--config", ".oxlintrc.json", "--format", "json", file],
        { cwd: process.cwd(), encoding: "utf8" }
      )
      assert.equal(result.error, undefined, result.error?.message)
      assert.notEqual(result.status, 0)
      const output = JSON.parse(result.stdout)
      const diagnostics = (output.diagnostics ?? []).filter(
        (diagnostic) => diagnostic.code === "project(no-raw-react-effects)"
      )
      assert.equal(diagnostics.length, 3, result.stderr || result.stdout)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it("recognizes namespace imports and ignores a shadowed local", () => {
    const imported = {
      node: { type: "ImportNamespaceSpecifier" },
      parent: { source: { value: "react" } },
    }
    const scope = {
      set: new Map([["React", { defs: [imported] }]]),
      upper: null,
    }
    const { visitor, reports } = effectRule(
      "/repo/apps/web/src/components/card.tsx",
      scope
    )
    visitor.CallExpression({
      type: "CallExpression",
      callee: {
        type: "MemberExpression",
        computed: false,
        object: { type: "Identifier", name: "React" },
        property: { type: "Identifier", name: "useLayoutEffect" },
      },
    })
    assert.equal(reports.length, 1)

    const shadowed = binding("React", { node: { type: "VariableDeclarator" } })
    const ignored = effectRule(
      "/repo/apps/web/src/components/card.tsx",
      shadowed
    )
    ignored.visitor.CallExpression({
      type: "CallExpression",
      callee: {
        type: "MemberExpression",
        computed: false,
        object: { type: "Identifier", name: "React" },
        property: { type: "Identifier", name: "useEffect" },
      },
    })
    assert.equal(ignored.reports.length, 0)
  })

  it("allows raw effects only in app hook directories", () => {
    const scope = binding("useEffect", {
      node: { type: "ImportSpecifier", imported: { name: "useEffect" } },
      parent: { source: { value: "react" } },
    })
    const { visitor } = effectRule(
      "/repo/apps/web/src/hooks/search/use-search.ts",
      scope
    )
    assert.equal(Object.keys(visitor).length, 0)
  })

  it("rejects the other frontend's hooks path and recognizes variable hook declarations", () => {
    const reports = []
    const visitor = plugin.rules["hooks-location"].create({
      filename: "/repo/apps/app/src/hooks/use-wrong-place.ts",
      report: (report) => reports.push(report),
    })
    visitor.VariableDeclarator({
      type: "VariableDeclarator",
      id: { name: "useWrongPlace" },
      init: {
        type: "ArrowFunctionExpression",
        body: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "useState" },
        },
      },
    })
    assert.equal(reports.length, 1)

    visitor.MethodDefinition({
      type: "MethodDefinition",
      kind: "method",
      key: { name: "useAnotherState" },
      value: {
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "CallExpression",
              callee: { type: "Identifier", name: "useMemo" },
            },
          ],
        },
      },
    })
    assert.equal(reports.length, 2)
  })
})

describe("Next App Router render component placement", () => {
  it("allows native conventions and non-rendering route helpers in both apps", async () => {
    const appRoot = await mkdtemp(
      join(process.cwd(), "apps/app/app/.route-render-rule-")
    )
    const webRoot = await mkdtemp(
      join(process.cwd(), "apps/web/src/app/.route-render-rule-")
    )
    const nativeFiles = [
      "page.tsx",
      "layout.tsx",
      "template.tsx",
      "default.tsx",
      "loading.tsx",
      "error.tsx",
      "global-error.tsx",
      "not-found.tsx",
      "forbidden.tsx",
      "unauthorized.tsx",
      "route.tsx",
      "robots.tsx",
      "manifest.tsx",
      "sitemap.tsx",
      "icon12.tsx",
      "apple-icon2.tsx",
      "opengraph-image12.tsx",
      "twitter-image14.tsx",
    ]
    const nativeDirectories = [
      join(appRoot, "(protected)", "@analytics"),
      join(webRoot, "(content)", "@results", "[[...terms]]"),
    ]

    try {
      for (const directory of nativeDirectories) {
        await mkdir(directory, { recursive: true })
        for (const file of nativeFiles) {
          const target = join(directory, file)
          await writeFile(
            target,
            "export default function NativeFile() { return <main /> }\n"
          )
          const result = lint(target)
          assert.equal(result.error, undefined, result.error?.message)
          const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
          assert.equal(
            diagnostics.filter(
              (diagnostic) =>
                diagnostic.code ===
                "project(no-render-components-in-route-tree)"
            ).length,
            0,
            `${target}: ${result.stderr || result.stdout}`
          )
        }
      }

      const helpers = [
        join(appRoot, "(protected)", "search-params.ts"),
        join(webRoot, "(content)", "blog", "blog-query.ts"),
        join(webRoot, "(content)", "blog", "types.ts"),
      ]
      const helperSources = [
        "export async function readSearchParams() { return new URLSearchParams() }\n",
        "export const pageSize = 10\nexport function loadPosts(page: number) { return { page } }\n",
        "export type BlogSearchPage = { posts: string[] }\n",
      ]
      for (const [index, target] of helpers.entries()) {
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, helperSources[index])
        const result = lint(target)
        assert.equal(result.error, undefined, result.error?.message)
        assert.equal(result.status, 0, result.stderr || result.stdout)
      }
    } finally {
      await Promise.all([
        rm(appRoot, { recursive: true, force: true }),
        rm(webRoot, { recursive: true, force: true }),
      ])
    }
  })

  it("rejects non-native render modules, JSX aliases, and React element factories", async () => {
    const appDirectory = await mkdtemp(
      join(process.cwd(), "apps/app/app/.route-render-rule-")
    )
    const webDirectory = await mkdtemp(
      join(process.cwd(), "apps/web/src/app/.route-render-rule-")
    )
    const fixtures = [
      {
        file: join(appDirectory, "(protected)", "blog-search.tsx"),
        source: "export function BlogSearch() { return <main /> }\n",
      },
      {
        file: join(appDirectory, "(protected)", "global-not-found.tsx"),
        source: "export default function GlobalNotFound() { return <main /> }\n",
      },
      {
        file: join(webDirectory, "(content)", "blog-search.tsx"),
        source:
          "const SearchView = () => <main />\nexport { SearchView as BlogSearch }\n",
      },
      {
        file: join(webDirectory, "(content)", "search-alias.tsx"),
        source:
          'import { createElement as makeElement } from "react"\nconst renderElement = makeElement\nexport const SearchView = () => renderElement("main")\n',
      },
      {
        file: join(appDirectory, "(protected)", "route-export.ts"),
        source:
          'import { SearchView as ImportedView } from "@/components/search-view"\nexport { ImportedView as BlogSearch }\n',
      },
      {
        file: join(webDirectory, "(content)", "route-export-all.ts"),
        source: 'export * from "@/components/search-view"\n',
      },
      {
        file: join(appDirectory, "(protected)", "search-runtime.tsx"),
        source:
          'import { jsx as render } from "react/jsx-runtime"\nexport const SearchView = () => render("main", {})\n',
      },
      {
        file: join(appDirectory, "(protected)", "client.tsx"),
        source:
          '"use client"\nimport { SearchView } from "@/components/search-view"\nexport function ClientBoundary() { return <SearchView /> }\n',
        allowed: true,
      },
      {
        file: join(webDirectory, "(content)", "client.tsx"),
        source:
          '"use client"\nimport SearchView from "@/components/search-view"\nexport default function ClientBoundary() { return <SearchView /> }\n',
        allowed: true,
      },
      {
        file: join(appDirectory, "(protected)", "client.tsx"),
        source:
          '"use client"\nexport function ClientBoundary() { return <main /> }\n',
      },
      {
        file: join(appDirectory, "providers.tsx"),
        source:
          '"use client"\nimport { QueryClientProvider } from "@tanstack/react-query"\nimport { ThemeProvider } from "@/components/providers/theme-provider"\nexport function RootProviders({ children }) { return <QueryClientProvider><ThemeProvider>{children}</ThemeProvider></QueryClientProvider> }\n',
        allowed: true,
      },
      {
        file: join(webDirectory, "providers.tsx"),
        source:
          '"use client"\nexport function RootProviders() { return <main /> }\n',
      },
    ]

    try {
      for (const fixture of fixtures) {
        await mkdir(dirname(fixture.file), { recursive: true })
        await writeFile(fixture.file, fixture.source)
        const result = lint(fixture.file)
        assert.equal(result.error, undefined, result.error?.message)
        const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
        assert.equal(
          diagnostics.filter(
            (diagnostic) =>
              diagnostic.code === "project(no-render-components-in-route-tree)"
          ).length,
          fixture.allowed ? 0 : 1,
          `${fixture.file}: ${result.stderr || result.stdout}`
        )
      }
    } finally {
      await Promise.all([
        rm(appDirectory, { recursive: true, force: true }),
        rm(webDirectory, { recursive: true, force: true }),
      ])
    }
  })
})

describe("oRPC middleware location rule", () => {
  it("rejects reusable middleware outside its folder and permits route composition", async () => {
    const orpcRoot = join(process.cwd(), "packages/api/src/orpc")
    const fixtureId = `${process.pid}-${Date.now()}`
    const rootMiddleware = join(
      orpcRoot,
      `auth-middleware.fixture-${fixtureId}.ts`
    )
    const internalDirectory = join(orpcRoot, "internal", `.lint-${fixtureId}`)
    const routeDirectory = join(orpcRoot, "routes", `.lint-${fixtureId}`)
    const middlewareDirectory = join(
      orpcRoot,
      "middleware",
      `.lint-${fixtureId}`
    )
    const testDirectory = join(
      process.cwd(),
      "packages/api/tests",
      `.lint-${fixtureId}`
    )
    const honoDirectory = join(
      process.cwd(),
      "packages/api/src/http/middleware",
      `.lint-${fixtureId}`
    )
    const internalModule = join(internalDirectory, "authorization.ts")
    const namespaceModule = join(
      internalDirectory,
      "namespace-authorization.ts"
    )
    const routeMiddleware = join(routeDirectory, "session-middleware.ts")
    const routeProcedure = join(routeDirectory, "local-procedure.ts")
    const canonicalMiddleware = join(middlewareDirectory, "authorization.ts")
    const typeModule = join(orpcRoot, `context.fixture-${fixtureId}.ts`)
    const testModule = join(testDirectory, "auth-middleware.test.ts")
    const honoModule = join(honoDirectory, "session.ts")

    try {
      await Promise.all([
        writeLintFixture(rootMiddleware, "export {}\n"),
        writeLintFixture(
          internalModule,
          'import { base as procedureBase } from "../../base.js"; export const guard = procedureBase.use(async ({ next }) => next())\n'
        ),
        writeLintFixture(
          namespaceModule,
          'import * as procedureBase from "../../base.js"; export const guard = procedureBase.base.middleware(async ({ next }) => next())\n'
        ),
        writeLintFixture(routeMiddleware, "export {}\n"),
        writeLintFixture(
          routeProcedure,
          'import { base } from "../../base.js"; export const route = base.middleware(async ({ next }) => next())\n'
        ),
        writeLintFixture(
          canonicalMiddleware,
          'import { base } from "../../base.js"; export const guard = base.middleware(async ({ next }) => next())\n'
        ),
        writeLintFixture(
          typeModule,
          "export type Middleware = (context: { user: string }) => void\n"
        ),
        writeLintFixture(
          testModule,
          'import { describe, expect, it } from "vitest"; import { base } from "../../src/orpc/base.js"; describe("fixture", () => { it("keeps test middleware outside rule scope", () => expect(base.middleware(async ({ next }) => next())).toBeDefined()) })\n'
        ),
        writeLintFixture(
          honoModule,
          'import type { MiddlewareHandler } from "hono"; export const session: MiddlewareHandler = async (_, next) => next()\n'
        ),
      ])

      const result = lintFiles([
        rootMiddleware,
        internalModule,
        namespaceModule,
        routeMiddleware,
        routeProcedure,
        canonicalMiddleware,
        typeModule,
        testModule,
        honoModule,
      ])
      assert.equal(result.error, undefined, result.error?.message)
      assert.notEqual(result.status, 0)
      const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
      const violations = diagnostics.filter(
        (diagnostic) => diagnostic.code === "project(orpc-middleware-location)"
      )
      assert.deepEqual(
        violations.map((diagnostic) => diagnostic.filename).sort(),
        [rootMiddleware, internalModule, namespaceModule, routeMiddleware]
          .map((file) => relative(process.cwd(), file).replaceAll("\\", "/"))
          .sort(),
        result.stderr || result.stdout
      )
    } finally {
      await Promise.all([
        rm(rootMiddleware, { force: true }),
        rm(typeModule, { force: true }),
        rm(internalDirectory, { recursive: true, force: true }),
        rm(routeDirectory, { recursive: true, force: true }),
        rm(middlewareDirectory, { recursive: true, force: true }),
        rm(testDirectory, { recursive: true, force: true }),
        rm(honoDirectory, { recursive: true, force: true }),
      ])
    }
  })
})

describe("CLI command structure rule", () => {
  const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
  const lint = (...files) =>
    spawnSync(
      oxlint,
      ["--config", ".oxlintrc.json", "--format", "json", ...files],
      { cwd: process.cwd(), encoding: "utf8" }
    )

  it("requires leaf commands to use the project factory and allows Commander group assembly", async () => {
    const groupDirectory = await mkdtemp(
      join(process.cwd(), "apps/cli/src/commands/.command-structure-rule-")
    )
    const indexFile = join(groupDirectory, "index.ts")
    const leafFile = join(groupDirectory, "sample.ts")
    try {
      const groupName = basename(groupDirectory)
      await writeFile(
        leafFile,
        `import { command as createCommand } from "@/lib/command.js"\nexport const sampleCommand = createCommand({ name: "sample", output: { success: { text: (value) => ({ kind: "text", message: String(value) }) } }, handler: async () => ({ status: "success", result: "ok", exitCode: 0 }) })\n`
      )
      await writeFile(
        indexFile,
        `import { Command } from "commander"\nimport { sampleCommand } from "@/commands/${groupName}/sample.js"\nexport const fixtureGroupCommand = new Command("${groupName}").addCommand(sampleCommand)\n`
      )

      const allowed = lint(indexFile, leafFile)
      assert.equal(allowed.error, undefined, allowed.error?.message)
      assert.equal(allowed.status, 0, allowed.stderr || allowed.stdout)

      const invalidFixtures = [
        {
          source:
            'import { Command } from "commander"\nexport const loginCommand = new Command("login")\n',
          message: "not import Command from commander",
        },
        {
          source:
            'import { createCommand } from "another-command-factory"\nexport const login = createCommand()\n',
          message: "created by the shared command() utility",
        },
        {
          source:
            'import { Command } from "commander"\nexport const loginCommand = new Command("login").action(() => {})\n',
          message: "must not register Commander actions directly",
        },
      ]
      for (const fixture of invalidFixtures) {
        const directory = await mkdtemp(
          join(
            process.cwd(),
            "apps/cli/src/commands/.command-structure-invalid-"
          )
        )
        try {
          const file = join(directory, "login.ts")
          await writeFile(join(directory, "index.ts"), "export {}\n")
          await writeFile(file, fixture.source)
          const rejected = lint(file)
          assert.equal(rejected.error, undefined, rejected.error?.message)
          assert.notEqual(
            rejected.status,
            0,
            rejected.stderr || rejected.stdout
          )
          const diagnostics = JSON.parse(rejected.stdout).diagnostics ?? []
          assert(
            diagnostics.some((diagnostic) =>
              diagnostic.message.includes(fixture.message)
            ),
            rejected.stderr || rejected.stdout
          )
        } finally {
          await rm(directory, { recursive: true, force: true })
        }
      }
    } finally {
      await rm(groupDirectory, { recursive: true, force: true })
    }
  })
})

describe("Next.js async page component name rule", () => {
  it("checks async page exports, resolves local declarations, and ignores other files and sync pages", async () => {
    const appDirectory = await mkdtemp(
      join(process.cwd(), "apps/app/app/page-component-name-rule-")
    )
    const componentDirectory = await mkdtemp(
      join(process.cwd(), "apps/app/components/.page-component-name-rule-")
    )
    const routePage = join(appDirectory, "page.tsx")
    const nonPageModule = join(componentDirectory, "card.tsx")
    const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
    const lint = (file) =>
      spawnSync(
        oxlint,
        ["--config", ".oxlintrc.json", "--format", "json", file],
        { cwd: process.cwd(), encoding: "utf8" }
      )

    try {
      const cases = [
        {
          name: "valid named declaration",
          file: routePage,
          source: "export default async function Page() { return null }\n",
          invalid: false,
        },
        {
          name: "valid named async function expression",
          file: routePage,
          source:
            "const Page = async function Page() { return null }\nexport default Page\n",
          invalid: false,
        },
        {
          name: "valid local function alias",
          file: routePage,
          source:
            "async function Page() { return null }\nconst Alias = Page\nexport default Alias\n",
          invalid: false,
        },
        {
          name: "valid local async arrow export",
          file: routePage,
          source: "const Page = async () => null\nexport default Page\n",
          invalid: false,
        },
        {
          name: "valid separately exported declaration",
          file: routePage,
          source:
            "async function Page() { return null }\nexport { Page as default }\n",
          invalid: false,
        },
        {
          name: "invalid prefixed declaration",
          file: routePage,
          source:
            "export default async function OrganizationsPage() { return null }\n",
          invalid: true,
        },
        {
          name: "invalid anonymous async arrow export",
          file: routePage,
          source: "export default async () => null\n",
          invalid: true,
        },
        {
          name: "invalid anonymous async function export",
          file: routePage,
          source: "export default async function () { return null }\n",
          invalid: true,
        },
        {
          name: "invalid prefixed local async arrow export",
          file: routePage,
          source:
            "const OrganizationsPage = async () => null\nexport default OrganizationsPage\n",
          invalid: true,
        },
        {
          name: "ignored synchronous page",
          file: routePage,
          source:
            "export default function OrganizationsPage() { return null }\n",
          invalid: false,
        },
        {
          name: "ignored async non-page module",
          file: nonPageModule,
          source:
            "export default async function OrganizationsPage() { return null }\n",
          invalid: false,
        },
        {
          name: "unresolved imported page binding is outside syntax-only scope",
          file: routePage,
          source: 'import Page from "./shared.js"\nexport default Page\n',
          invalid: false,
        },
        {
          name: "module default re-export is outside syntax-only scope",
          file: routePage,
          source: 'export { default } from "./shared.js"\n',
          invalid: false,
        },
      ]

      for (const fixture of cases) {
        await writeFile(fixture.file, fixture.source)
        const result = lint(fixture.file)
        assert.equal(result.error, undefined, result.error?.message)
        const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
        const ruleDiagnostics = diagnostics.filter(
          (diagnostic) =>
            diagnostic.code === "project(next-page-component-name)"
        )
        assert.equal(
          ruleDiagnostics.length,
          fixture.invalid ? 1 : 0,
          `${fixture.name}: ${result.stderr || result.stdout}`
        )
      }
    } finally {
      await Promise.all([
        rm(appDirectory, { recursive: true, force: true }),
        rm(componentDirectory, { recursive: true, force: true }),
      ])
    }
  })
})

function fetchRule(filename, scope = { set: new Map(), upper: null }) {
  const reports = []
  const visitor = plugin.rules["no-ambient-fetch"].create({
    filename,
    sourceCode: { getScope: () => scope },
    report: (report) => reports.push(report),
  })
  return { visitor, reports }
}

const FETCH_CHILD_KEYS = [
  "callee",
  "arguments",
  "object",
  "property",
  "init",
  "key",
  "value",
]

function visitTree(visitor, node, parent = null) {
  node.parent = parent
  if (node.type === "Identifier") visitor.Identifier?.(node)
  if (node.type === "MemberExpression") visitor.MemberExpression?.(node)
  for (const key of FETCH_CHILD_KEYS) {
    const value = node[key]
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child) visitTree(visitor, child, node)
    }
  }
}

function identifier(name) {
  return { type: "Identifier", name }
}

function member(object, property) {
  return {
    type: "MemberExpression",
    computed: false,
    object,
    property,
  }
}

function declarator(name, init) {
  return { type: "VariableDeclarator", id: identifier(name), init }
}

describe("project fetch rules", () => {
  it("flags a direct fetch call in apps/web and apps/app", () => {
    const { visitor, reports } = fetchRule("/repo/apps/web/src/lib/data.ts")
    visitTree(visitor, {
      type: "CallExpression",
      callee: identifier("fetch"),
      arguments: [],
    })
    assert.equal(reports.length, 1)
  })

  it("flags a fetch reference assigned to a variable", () => {
    const { visitor, reports } = fetchRule("/repo/apps/app/lib/transport.ts")
    visitTree(visitor, declarator("transport", identifier("fetch")))
    assert.equal(reports.length, 1)
  })

  it("flags a fetch reference passed as an argument", () => {
    const { visitor, reports } = fetchRule("/repo/apps/app/lib/transport.ts")
    visitTree(visitor, {
      type: "CallExpression",
      callee: identifier("createClient"),
      arguments: [identifier("fetch")],
    })
    assert.equal(reports.length, 1)
  })

  it("flags a global fetch alias such as const f = globalThis.fetch", () => {
    const { visitor, reports } = fetchRule("/repo/apps/web/src/lib/alias.ts")
    visitTree(
      visitor,
      declarator("load", member(identifier("globalThis"), identifier("fetch")))
    )
    assert.equal(reports.length, 1)
  })

  it("flags window.fetch read through bind, reporting only the member read", () => {
    const { visitor, reports } = fetchRule("/repo/apps/app/lib/interceptor.ts")
    visitTree(
      visitor,
      member(
        member(identifier("window"), identifier("fetch")),
        identifier("bind")
      )
    )
    assert.equal(reports.length, 1)
  })

  it("ignores a fetch bound by a local declaration or import", () => {
    const scope = {
      set: new Map([["fetch", { defs: [{ type: "ImportBinding" }] }]]),
      upper: null,
    }
    const { visitor, reports } = fetchRule(
      "/repo/apps/app/lib/transport.ts",
      scope
    )
    visitTree(visitor, {
      type: "CallExpression",
      callee: identifier("fetch"),
      arguments: [],
    })
    assert.equal(reports.length, 0)
  })

  it("ignores named API methods and property keys called fetch", () => {
    const { visitor, reports } = fetchRule("/repo/apps/app/lib/client.ts")
    visitTree(visitor, {
      type: "CallExpression",
      callee: member(identifier("api"), identifier("fetch")),
      arguments: [],
    })
    visitTree(visitor, {
      type: "Property",
      key: identifier("fetch"),
      value: identifier("loader"),
      computed: false,
      shorthand: false,
    })
    assert.equal(reports.length, 0)
  })

  it("registers no handlers outside the two apps", () => {
    const { visitor } = fetchRule("/repo/packages/api/src/client/web.ts")
    assert.equal(visitor.Identifier, undefined)
    assert.equal(visitor.MemberExpression, undefined)
  })

  it("rejects fetch references in app source and leaves package transport allowed", async () => {
    const appDirectory = await mkdtemp(
      join(process.cwd(), "apps/web/src/lib/.ambient-fetch-rule-")
    )
    const packageDirectory = await mkdtemp(
      join(process.cwd(), "packages/api/src/client/.ambient-fetch-rule-")
    )
    const appFile = join(appDirectory, "fixture.ts")
    const packageFile = join(packageDirectory, "fixture.ts")
    try {
      const source = [
        'export const call = () => fetch("/api/blog/posts")',
        "export const transport = fetch",
        "export const alias = globalThis.fetch",
        "export const passed = [fetch]",
        "",
      ].join("\n")
      await writeFile(appFile, source)
      await writeFile(packageFile, source)
      const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
      const lint = (file) =>
        spawnSync(
          oxlint,
          ["--config", ".oxlintrc.json", "--format", "json", file],
          { cwd: process.cwd(), encoding: "utf8" }
        )
      const count = (result) =>
        (JSON.parse(result.stdout).diagnostics ?? []).filter(
          (diagnostic) => diagnostic.code === "project(no-ambient-fetch)"
        ).length

      const appResult = lint(appFile)
      assert.equal(appResult.error, undefined, appResult.error?.message)
      assert.equal(count(appResult), 4, appResult.stderr || appResult.stdout)

      const packageResult = lint(packageFile)
      assert.equal(packageResult.error, undefined, packageResult.error?.message)
      assert.equal(count(packageResult), 0, packageResult.stderr || packageResult.stdout)
    } finally {
      await Promise.all([
        rm(appDirectory, { recursive: true, force: true }),
        rm(packageDirectory, { recursive: true, force: true }),
      ])
    }
  })
})

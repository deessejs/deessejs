import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, it } from "node:test"

const RULE_CODE = "project(no-page-named-component)"

function lint(file) {
  const oxlint = join(process.cwd(), "node_modules/.bin/oxlint")
  return spawnSync(
    oxlint,
    ["--config", ".oxlintrc.json", "--format", "json", file],
    { cwd: process.cwd(), encoding: "utf8" }
  )
}

describe("no-page-named-component rule", () => {
  it("rejects UI components named Page or ending in Page inside components directories only", async () => {
    const appComponents = await mkdtemp(
      join(process.cwd(), "apps/app/components/.no-page-named-component-")
    )
    const webComponents = await mkdtemp(
      join(process.cwd(), "apps/web/src/components/.no-page-named-component-")
    )
    const appRoute = await mkdtemp(
      join(process.cwd(), "apps/app/app/no-page-named-component-")
    )
    const appModule = await mkdtemp(
      join(process.cwd(), "apps/app/app/.no-page-named-component-")
    )
    const componentFile = join(appComponents, "fixture.tsx")
    const webComponentFile = join(webComponents, "fixture.tsx")
    const routePage = join(appRoute, "page.tsx")
    const routeModule = join(appModule, "screen.tsx")

    try {
      const cases = [
        {
          name: "rejects an exported function named Page",
          file: componentFile,
          source: "export function Page() { return null }\n",
          invalid: true,
        },
        {
          name: "rejects an exported function ending in Page",
          file: componentFile,
          source: "export function ReferencePage() { return null }\n",
          invalid: true,
        },
        {
          name: "rejects a default export function ending in Page",
          file: componentFile,
          source: "export default function SettingsPage() { return null }\n",
          invalid: true,
        },
        {
          name: "rejects an arrow component ending in Page",
          file: componentFile,
          source: "export const OverviewPage = () => null\n",
          invalid: true,
        },
        {
          name: "rejects a local function expression named Page",
          file: componentFile,
          source: "const Page = function Page() { return null }\nexport { Page }\n",
          invalid: true,
        },
        {
          name: "rejects a non-exported component ending in Page in the web app",
          file: webComponentFile,
          source: "function IndexPage() { return null }\nexport { IndexPage }\n",
          invalid: true,
        },
        {
          name: "ignores types and interfaces named after pages",
          file: componentFile,
          source:
            "export type SettingsPage = { title: string }\nexport interface ReferencePageProps { id: string }\n",
          invalid: false,
        },
        {
          name: "ignores constants that end in Page",
          file: componentFile,
          source: 'export const ReferencePageId = "index"\n',
          invalid: false,
        },
        {
          name: "ignores lowercase helpers ending in Page",
          file: componentFile,
          source: "export function getPostPage() { return null }\n",
          invalid: false,
        },
        {
          name: "ignores component names that start with Page",
          file: componentFile,
          source: "export function PageHeader() { return null }\n",
          invalid: false,
        },
        {
          name: "ignores Next.js route page modules",
          file: routePage,
          source: "export default function ProjectsPage() { return null }\n",
          invalid: false,
        },
        {
          name: "ignores route-local screen modules outside components",
          file: routeModule,
          source: "export function ProjectsPage() { return null }\n",
          invalid: false,
        },
      ]

      for (const fixture of cases) {
        await writeFile(fixture.file, fixture.source)
        const result = lint(fixture.file)
        assert.equal(result.error, undefined, result.error?.message)
        const diagnostics = JSON.parse(result.stdout).diagnostics ?? []
        const ruleDiagnostics = diagnostics.filter(
          (diagnostic) => diagnostic.code === RULE_CODE
        )
        assert.equal(
          ruleDiagnostics.length,
          fixture.invalid ? 1 : 0,
          `${fixture.name}: ${result.stderr || result.stdout}`
        )
      }
    } finally {
      await Promise.all([
        rm(appComponents, { recursive: true, force: true }),
        rm(webComponents, { recursive: true, force: true }),
        rm(appRoute, { recursive: true, force: true }),
        rm(appModule, { recursive: true, force: true }),
      ])
    }
  })
})

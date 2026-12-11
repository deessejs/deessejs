import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../fixtures/design-system")
const require = createRequire(import.meta.url)
const shadcnCli = require.resolve("shadcn")
const requireShadcn = createRequire(shadcnCli)
const typescript = requireShadcn("typescript") as {
  ScriptTarget: { ESNext: number }
  JsxEmit: { ReactJSX: number }
  transpileModule: (source: string, options: { reportDiagnostics: boolean; compilerOptions: { target: number; jsx: number } }) => { diagnostics?: readonly unknown[] }
}
const projects: string[] = []

afterEach(async () => {
  await Promise.all(projects.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

describe("shadcn registry install fixtures", () => {
  it("installs primitive, one- and multi-file compositions, and a nested Button Section for Radix and Base UI", async () => {
    for (const style of ["radix-vega", "base-vega"]) {
    const project = await mkdtemp(join(tmpdir(), `deesse-registry-${style}-`))
    projects.push(project)
    await writeFile(join(project, "package.json"), JSON.stringify({ name: "registry-fixture", private: true }))
    await writeFile(join(project, "tsconfig.json"), JSON.stringify({
      compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
    }))
    await writeFile(join(project, "components.json"), JSON.stringify({
      "$schema": "https://ui.shadcn.com/schema.json",
      style,
      rsc: true,
      tsx: true,
      tailwind: { config: "", css: "src/app/globals.css", baseColor: "neutral", cssVariables: true, prefix: "" },
      aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" },
    }))
    await mkdir(join(project, "src/app"), { recursive: true })
    await writeFile(join(project, "src/app/globals.css"), "@import 'tailwindcss';\n")

    for (const fixture of ["compact-action.registry-item.json", "call-to-action.registry-item.json", "action-card.registry-item.json", "notice-card.registry-item.json"]) {
      try {
        execFileSync(process.execPath, [shadcnCli, "add", join(root, fixture), "--cwd", project, "--yes"], {
          encoding: "utf8",
          stdio: "pipe",
        })
      } catch (error) {
        const output = getCommandOutput(error)
        throw new Error(`shadcn could not install ${fixture}: ${output}`, { cause: error })
      }
    }

    const section = await readFile(join(project, "components/sections/notice-card.tsx"), "utf8")
    const sectionCopy = await readFile(join(project, "components/sections/notice-card-copy.tsx"), "utf8")
    const component = await readFile(join(project, "components/ui/compact-action.tsx"), "utf8")
    const composition = await readFile(join(project, "components/call-to-action.tsx"), "utf8")
    const multiFileComposition = await readFile(join(project, "components/action-card.tsx"), "utf8")
    const compositionHelper = await readFile(join(project, "components/action-label.ts"), "utf8")
    expect(section).toContain("NoticeCardCopy")
    expect(sectionCopy).toContain("Read the guide")
    expect(component).toContain("CompactAction")
    expect(section).toContain("Button")
    expect(composition).toContain("Button")
    expect(multiFileComposition).toContain("getActionLabel")
    expect(compositionHelper).toContain("Continue")
    await compileInstalledSource(project)

    const buttonPath = join(project, "components/ui/button.tsx")
    const originalButton = await readFile(buttonPath, "utf8")
    await writeFile(buttonPath, `${originalButton}\n// customized-local-button\n`)
    execFileSync(process.execPath, [shadcnCli, "add", join(root, "call-to-action.registry-item.json"), "--cwd", project], {
      encoding: "utf8",
      input: "n\n",
      stdio: "pipe",
    })
    expect(await readFile(buttonPath, "utf8")).toContain("customized-local-button")
    execFileSync(process.execPath, [shadcnCli, "add", "button", "--cwd", project, "--overwrite", "--yes"], {
      encoding: "utf8",
      stdio: "pipe",
    })
    expect(await readFile(buttonPath, "utf8")).not.toContain("customized-local-button")
    }
  }, 120_000)
})

async function compileInstalledSource(project: string): Promise<void> {
  const visit = async (directory: string): Promise<void> => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) {
        await visit(path)
      } else if (/\.[cm]?tsx?$/.test(entry.name)) {
        const source = await readFile(path, "utf8")
        const result = typescript.transpileModule(source, {
          reportDiagnostics: true,
          compilerOptions: { target: typescript.ScriptTarget.ESNext, jsx: typescript.JsxEmit.ReactJSX },
        })
        expect(result.diagnostics ?? []).toEqual([])
      }
    }
  }
  await visit(join(project, "components"))
}

function getCommandOutput(error: unknown): string {
  if (typeof error !== "object") return ""
  if (error === null) return ""
  if (!("stdout" in error)) return ""
  const output = Reflect.get(error, "stdout")
  return typeof output === "string" ? output : ""
}

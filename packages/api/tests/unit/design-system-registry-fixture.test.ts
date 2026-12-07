import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../fixtures/design-system")
const require = createRequire(import.meta.url)
const shadcnCli = require.resolve("shadcn")
const projects: string[] = []

afterEach(async () => {
  await Promise.all(projects.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

describe("shadcn registry install fixtures", () => {
  it("installs a registry:ui Component and a multi-file registry:block Section", async () => {
    const project = await mkdtemp(join(tmpdir(), "deesse-registry-fixture-"))
    projects.push(project)
    await writeFile(join(project, "package.json"), JSON.stringify({ name: "registry-fixture", private: true }))
    await writeFile(join(project, "tsconfig.json"), JSON.stringify({
      compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
    }))
    await writeFile(join(project, "components.json"), JSON.stringify({
      "$schema": "https://ui.shadcn.com/schema.json",
      style: "new-york",
      rsc: true,
      tsx: true,
      tailwind: { config: "", css: "src/app/globals.css", baseColor: "neutral", cssVariables: true, prefix: "" },
      aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" },
    }))
    await mkdir(join(project, "src/app"), { recursive: true })
    await writeFile(join(project, "src/app/globals.css"), "@import 'tailwindcss';\n")

    for (const fixture of ["compact-action.registry-item.json", "notice-card.registry-item.json"]) {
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
    expect(section).toContain("NoticeCardCopy")
    expect(sectionCopy).toContain("Read the guide")
    expect(component).toContain("CompactAction")
  }, 60_000)
})

function getCommandOutput(error: unknown): string {
  if (typeof error !== "object") return ""
  if (error === null) return ""
  if (!("stdout" in error)) return ""
  const output = Reflect.get(error, "stdout")
  return typeof output === "string" ? output : ""
}

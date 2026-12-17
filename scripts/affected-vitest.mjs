#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"

const root = new URL("../", import.meta.url)
const repo = root.pathname
const fallback = () => {
  console.log("Affected test selection is uncertain; running the full Vitest/Turbo test task.")
  process.exit(spawnSync("pnpm", ["turbo", "test"], { cwd: repo, stdio: "inherit" }).status ?? 1)
}

try {
  const base = process.env.AFFECTED_TEST_BASE
  const head = process.env.AFFECTED_TEST_HEAD
  if (!base || !head || !/^[0-9a-f]{40}$/i.test(base) || !/^[0-9a-f]{40}$/i.test(head)) throw new Error("missing or invalid commit refs")
  const mergeBase = execFileSync("git", ["merge-base", base, head], { cwd: repo, encoding: "utf8" }).trim()
  if (!mergeBase) throw new Error("merge base not found")
  const raw = execFileSync("git", ["diff", "--name-status", "-z", "--find-renames", `${mergeBase}...${head}`], { cwd: repo })
  const entries = raw.toString().split("\0").filter(Boolean)
  const changes = []
  for (let i = 0; i < entries.length;) {
    const status = entries[i++]
    if (/^[RC]/.test(status)) { i += 2; throw new Error("rename or copy detected") }
    const path = entries[i++]
    if (status !== "A" && status !== "M") throw new Error(`uncertain change status ${status}`)
    changes.push({ status, path })
  }
  if (changes.length === 0) {
    console.log("No changed files in the merge-base comparison; no Vitest files selected.")
    process.exit(0)
  }

  // Only ordinary source and test files are supported. Config, package metadata,
  // generated output, shared setup, scripts and cross-workspace files go full-suite.
  const packageFiles = new Map()
  for (const dir of ["apps", "packages"]) {
    for (const name of execFileSync("find", [`${repo}/${dir}`, "-mindepth", "2", "-maxdepth", "2", "-name", "package.json", "-print"], { encoding: "utf8" }).trim().split("\n").filter(Boolean)) {
      const pkg = JSON.parse(readFileSync(name, "utf8"))
      if (pkg.scripts?.test?.includes("vitest")) packageFiles.set(name.slice(repo.length + 1, -"package.json".length), pkg.name)
    }
  }
  const grouped = new Map()
  for (const { status, path } of changes) {
    const owner = [...packageFiles.keys()].find(prefix => path.startsWith(prefix))
    // Package entrypoints may be imported by other workspaces; without a
    // repository-wide dependency graph, those changes require the full suite.
    if (owner?.startsWith("packages/")) throw new Error(`cross-workspace impact cannot be excluded: ${path}`)
    if (!owner || /(^|\/)(package\.json|[^/]*vitest[^/]*|vite\.config\.[^/]+|tsconfig[^/]*|[^/]*setup[^/]*)$/.test(path) || /(^|\/)(dist|generated|\.turbo)\//.test(path) || !/\.(?:[cm]?[jt]sx?)$/.test(path)) throw new Error(`unsupported or shared impact: ${path}`)
    const relative = path.slice(owner.length)
    if (!relative.startsWith("src/") && !relative.startsWith("tests/") && !relative.startsWith("test/")) throw new Error(`unsupported path: ${path}`)
    if (/\bimport\s*\(\s*(?!["'`])/.test(readFileSync(`${repo}/${path}`, "utf8"))) throw new Error(`computed dynamic import may hide impact: ${path}`)
    if (!grouped.has(owner)) grouped.set(owner, { name: packageFiles.get(owner), files: [] })
    grouped.get(owner).files.push(relative)
  }

  for (const [workspace, selection] of grouped) {
    console.log(`Running related Vitest selection in ${selection.name}: ${selection.files.join(", ")}`)
    const result = spawnSync("pnpm", ["--filter", selection.name, "exec", "vitest", "related", "--passWithNoTests", ...selection.files], { cwd: repo, stdio: "inherit" })
    if (result.status !== 0) process.exit(result.status ?? 1)
    console.log(`Vitest reported no matching tests or completed the related selection for ${workspace}.`)
  }
} catch (error) {
  console.error(`Affected selection unavailable: ${error.message}`)
  fallback()
}

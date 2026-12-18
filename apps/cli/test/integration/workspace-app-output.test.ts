import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { applyAddPlan } from "../../src/utils/add-executor.js"
import { resolveAddPlan } from "../../src/utils/add-block.js"

const fixturePath = resolve(import.meta.dirname, "../fixtures/workspace-app-block")
const temporaryDirectories: string[] = []
const originalDirectory = process.cwd()

afterEach(async () => {
  process.chdir(originalDirectory)
  await Promise.all(temporaryDirectories.splice(0).map(removeDirectory))
})

describe("workspace app block integration", () => {
  it("creates the default and custom app names in the discovered pnpm workspace", testAppCreation)
  it("preserves existing files when a workspace package name collides", testCollision)
})

async function testAppCreation() {
  const root = await createWorkspace()
  process.chdir(join(root, "apps/cli"))
  await addFixture()
  await addFixture("handbook")
  const rerun = await resolveAddPlan(fixturePath, { name: "handbook" })
  expect(rerun.plan.writes).toEqual([])
  expect(await appName(root, "starter")).toBe("starter")
  expect(await appName(root, "handbook")).toBe("handbook")
  expect(
    JSON.parse(await readFile(join(root, "apps/cli/package.json"), "utf8"))
  ).toMatchObject({ keep: "unchanged" })
}

async function testCollision() {
  const root = await createWorkspace()
  const existing = await createExistingApp(root, "collision")
  process.chdir(root)
  await expect(resolveAddPlan(fixturePath, { name: "collision" })).rejects.toThrow()
  expect(await readFile(existing.manifest, "utf8")).toBe(existing.manifestContents)
  expect(await readFile(existing.marker, "utf8")).toBe("user-owned")
  await expect(readFile(join(root, ".deesse/blocks.json"), "utf8")).rejects.toMatchObject({ code: "ENOENT" })
}

async function addFixture(name?: string) {
  const options = name ? { name } : {}
  const prepared = await resolveAddPlan(fixturePath, options)
  await applyAddPlan(prepared.cwd, prepared.plan.writes)
}

async function createWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "deesse-cli-workspace-app-"))
  temporaryDirectories.push(root)
  await writeRootFiles(root)
  return root
}

async function writeRootFiles(root: string) {
  await mkdir(join(root, "apps/cli"), { recursive: true })
  await writeFile(join(root, "package.json"), JSON.stringify({
    name: "workspace-app-fixture",
    private: true,
    packageManager: "pnpm@11.0.0",
  }))
  await writeFile(join(root, "pnpm-workspace.yaml"), "packages:\n  - 'apps/*'\n  - '!apps/internal-*'\n")
  await writeFile(join(root, "apps/cli/package.json"), JSON.stringify({ name: "cli", private: true, keep: "unchanged" }))
}

async function createExistingApp(root: string, name: string) {
  const directory = join(root, "apps", name)
  await mkdir(directory, { recursive: true })
  const manifest = join(directory, "package.json")
  const marker = join(directory, "owner.txt")
  const manifestContents = JSON.stringify({ name, private: true })
  await writeFile(manifest, manifestContents)
  await writeFile(marker, "user-owned")
  return { manifest, marker, manifestContents }
}

async function appName(root: string, name: string) {
  const contents = await readFile(join(root, "apps", name, "package.json"), "utf8")
  return (JSON.parse(contents) as { name: string }).name
}

async function removeDirectory(directory: string) {
  await rm(directory, { recursive: true, force: true })
}

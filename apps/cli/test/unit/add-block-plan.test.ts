import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  parseBlockDescriptor,
  type BlockDescriptorV1,
} from "@workspace/registry/v1"
import { createAddPlan } from "../../src/utils/add-plan.js"
import type { AddBlockFile } from "../../src/utils/add-types.js"
import { validateWorkspaceAppDestination } from "../../src/utils/pnpm-workspace.js"
import { resolveBlockAssets } from "../../src/utils/resolve-block-info.js"
import { resolve } from "node:path"

type TestFixture = {
  cwd: string
  targetPath: string
  descriptor: BlockDescriptorV1
}

const temporaryDirectories: string[] = []
const outputManifest = JSON.stringify({
  name: "@workspace/cache",
  dependencies: { "@upstash/redis": "^1.0.0" },
})
const blockFiles: AddBlockFile[] = [
  {
    from: "package.json",
    contents: outputManifest,
    to: { package: "cache", path: "package.json" },
  },
  {
    from: "index.ts",
    contents: "export {}",
    to: { package: "cache", path: "src/index.ts" },
  },
]
const descriptorInput = {
  $schema: "https://app.deessejs.com/schema/block/v1.json",
  formatVersion: 1,
  name: "upstash-redis",
  version: "1.0.0",
  description: "Adds Upstash Redis.",
  provides: [{ capability: "cache", provider: "upstash", package: "cache" }],
  install: {
    packages: [{ id: "cache", path: "packages/cache" }],
    files: [
      { from: "package.json", to: { package: "cache", path: "package.json" } },
      { from: "index.ts", to: { package: "cache", path: "src/index.ts" } },
    ],
    environment: [
      { name: "UPSTASH_REDIS_REST_URL", required: true, secret: false },
      { name: "UPSTASH_REDIS_REST_TOKEN", required: true, secret: true },
    ],
  },
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true }))
  )
})

describe("block installation planning", () => {
  it("links only the output package and preserves its own dependencies", async () => {
    const fixture = await createFixture()
    const plan = await createPlan(fixture)
    await expectConsumerLink(plan, fixture)
    expectOutputDependencies()
    await expectEnvironmentDeclaration(plan, fixture)
  })
})

describe("workspace app block planning", () => {
  it("loads the Fumadocs fixture with MDX, search, and LLM routes", async () => {
    const sourcePath = resolve(import.meta.dirname, "../fixtures/fumadocs-block")
    const loaded = await resolveBlockAssets(sourcePath)
    expect(loaded.descriptor.install.workspaceApp?.defaultName).toBe("docs")
    const cwd = await createWorkspaceRoot()
    const workspace = {
      root: cwd,
      includes: ["apps/*"],
      excludes: [],
      packages: [{ name: "cli", path: join(cwd, "apps/cli") }],
    }
    const plan = await createAddPlan({
      cwd,
      workspaceApp: {
        id: "fumadocs",
        name: "docs",
        root: "apps",
        workspace,
      },
      descriptor: loaded.descriptor,
      files: loaded.files,
      identity: "fixture:fumadocs",
      revision: "fixture-revision",
      state: { version: 1, installations: [] },
      statePath: join(cwd, ".deesse/blocks.json"),
      packageManager: { pm: "pnpm" },
    })
    const manifestWrite = plan.writes.find(
      (write) => write.path === join(cwd, "apps/docs/package.json")
    )
    expect(JSON.parse(new TextDecoder().decode(manifestWrite?.contents)).name).toBe("docs")
    const outputPaths = plan.writes.map((write) => write.path)
    expect(outputPaths).toContain(join(cwd, "apps/docs/src/app/api/search/route.ts"))
    expect(outputPaths).toContain(join(cwd, "apps/docs/src/app/llms.txt/route.ts"))
    expect(outputPaths).toContain(join(cwd, "apps/docs/src/app/llms-full.txt/route.ts"))
    expect(outputPaths).not.toContain(join(cwd, "apps/cli/package.json"))
    const outputs = loaded.files.map((file) => file.to)
    expect(outputs).toContainEqual({ workspaceApp: "fumadocs", path: "content/docs/index.mdx" })
    expect(outputs).toContainEqual({ workspaceApp: "fumadocs", path: "src/app/api/search/route.ts" })
    expect(outputs).toContainEqual({ workspaceApp: "fumadocs", path: "src/app/llms.txt/route.ts" })
    expect(outputs).toContainEqual({ workspaceApp: "fumadocs", path: "src/app/llms-full.txt/route.ts" })
  })

  it("creates a named app without linking it to an existing package", async () => {
    const cwd = await createWorkspaceRoot()
    const descriptor = parseWorkspaceAppDescriptor()
    const workspace = {
      root: cwd,
      includes: ["apps/*"],
      excludes: ["apps/private"],
      packages: [{ name: "cli", path: join(cwd, "apps/cli") }],
    }
    const plan = await createAddPlan({
      cwd,
      workspaceApp: {
        id: "fumadocs",
        name: "handbook",
        root: "apps",
        workspace,
      },
      descriptor,
      files: workspaceAppFiles,
      identity: "fixture:fumadocs",
      revision: "revision-one",
      state: { version: 1, installations: [] },
      statePath: join(cwd, ".deesse/blocks.json"),
      packageManager: { pm: "pnpm" },
    })
    const manifestWrite = plan.writes.find(
      (write) => write.path === join(cwd, "apps/handbook/package.json")
    )
    expect(manifestWrite).toBeDefined()
    expect(JSON.parse(new TextDecoder().decode(manifestWrite?.contents))).toEqual({
      name: "handbook",
      private: true,
      scripts: { build: "next build" },
      dependencies: { next: "16.4.6" },
    })
    expect(plan.writes.some((write) => write.path.endsWith("apps/cli/package.json"))).toBe(false)
    expect(
      validateWorkspaceAppDestination(workspace, "apps", "handbook")
    ).toBe(join(cwd, "apps/handbook"))
  })

  it("rejects unsafe names, excluded workspace paths, and destination collisions", async () => {
    const cwd = await createWorkspaceRoot()
    const workspace = {
      root: cwd,
      includes: ["apps/*"],
      excludes: ["apps/private"],
      packages: [],
    }
    expect(() => validateWorkspaceAppDestination(workspace, "apps", "../web")).toThrow()
    expect(() => validateWorkspaceAppDestination(workspace, "apps", "private")).toThrow()
    expect(() => validateWorkspaceAppDestination(workspace, "../outside", "docs")).toThrow()

    const descriptor = parseWorkspaceAppDescriptor()
    await mkdir(join(cwd, "apps/handbook/src"), { recursive: true })
    await writeFile(join(cwd, "apps/handbook/src/page.tsx"), "owner content")
    await expect(
      createAddPlan({
        cwd,
        workspaceApp: { id: "fumadocs", name: "handbook", root: "apps", workspace },
        descriptor,
        files: workspaceAppFiles,
        identity: "fixture:fumadocs",
        revision: "revision-one",
        state: { version: 1, installations: [] },
        statePath: join(cwd, ".deesse/blocks.json"),
        packageManager: { pm: "pnpm" },
      })
    ).rejects.toThrow("File conflict")
    expect(await readFile(join(cwd, "apps/handbook/src/page.tsx"), "utf8")).toBe("owner content")
    await expect(readFile(join(cwd, ".deesse/blocks.json"), "utf8")).rejects.toMatchObject({ code: "ENOENT" })
  })

  it("rejects an existing app directory even when planned files do not collide", async () => {
    const cwd = await createWorkspaceRoot()
    const workspace = {
      root: cwd,
      includes: ["apps/*"],
      excludes: [],
      packages: [],
    }
    await mkdir(join(cwd, "apps/docs"), { recursive: true })
    await writeFile(join(cwd, "apps/docs/owner.txt"), "owner content")
    await expect(
      createAddPlan({
        cwd,
        workspaceApp: { id: "fumadocs", name: "docs", root: "apps", workspace },
        descriptor: parseWorkspaceAppDescriptor(),
        files: workspaceAppFiles,
        identity: "fixture:fumadocs",
        revision: "revision-one",
        state: { version: 1, installations: [] },
        statePath: join(cwd, ".deesse/blocks.json"),
        packageManager: { pm: "pnpm" },
      })
    ).rejects.toThrow("destination apps/docs already exists")
    expect(await readFile(join(cwd, "apps/docs/owner.txt"), "utf8")).toBe("owner content")
  })
})

const workspaceAppFiles: AddBlockFile[] = [
  {
    from: "package.json",
    contents: JSON.stringify({
      name: "docs",
      private: true,
      scripts: { build: "next build" },
      dependencies: { next: "16.4.6" },
    }),
    to: { workspaceApp: "fumadocs", path: "package.json" },
  },
  {
    from: "page.tsx",
    contents: "export default function Page() { return <main>Docs</main> }",
    to: { workspaceApp: "fumadocs", path: "src/page.tsx" },
  },
]

async function createWorkspaceRoot(): Promise<string> {
  const cwd = await mkdtemp(join(tmpdir(), "deesse-workspace-app-"))
  temporaryDirectories.push(cwd)
  await writeFile(join(cwd, "pnpm-workspace.yaml"), "packages:\n  - 'apps/*'\n  - '!apps/private'\n")
  return cwd
}

function parseWorkspaceAppDescriptor(): BlockDescriptorV1 {
  const result = parseBlockDescriptor({
    $schema: "https://app.deessejs.com/schema/block/v1.json",
    formatVersion: 1,
    name: "fumadocs",
    version: "1.0.0",
    description: "Adds a standalone docs app.",
    provides: [],
    install: {
      packages: [],
      workspaceApp: { id: "fumadocs", root: "apps", defaultName: "docs" },
      files: [
        { from: "package.json", to: { workspaceApp: "fumadocs", path: "package.json" } },
        { from: "page.tsx", to: { workspaceApp: "fumadocs", path: "src/page.tsx" } },
      ],
    },
  })
  if (!result.success) throw new Error("Workspace app descriptor fixture must be valid.")
  return result.data
}

async function createFixture(): Promise<TestFixture> {
  const cwd = await mkdtemp(join(tmpdir(), "deesse-add-plan-"))
  temporaryDirectories.push(cwd)
  const targetPath = join(cwd, "apps/web/package.json")
  await writeProjectFixture(cwd, targetPath)
  return { cwd, targetPath, descriptor: parseDescriptor() }
}

async function writeProjectFixture(cwd: string, targetPath: string) {
  await mkdir(join(cwd, "apps/web"), { recursive: true })
  await writeFile(
    targetPath,
    JSON.stringify({ name: "@demo/web", dependencies: { react: "^19.0.0" } })
  )
  await writeFile(
    join(cwd, "deesse.json"),
    JSON.stringify({
      formatVersion: 1,
      packageTargets: { web: { root: "apps/web" } },
    })
  )
  await writeFile(
    join(cwd, "pnpm-workspace.yaml"),
    "packages:\n  - packages/*\ncatalog:\n  typescript: ^6.0.0\n"
  )
}

function parseDescriptor() {
  const descriptor = parseBlockDescriptor(descriptorInput)
  if (!descriptor.success)
    throw new Error("Test descriptor fixture must be valid.")
  return descriptor.data
}

async function createPlan(fixture: TestFixture) {
  return createAddPlan({
    cwd: fixture.cwd,
    targetId: "web",
    targetPath: fixture.targetPath,
    targetManifest: { name: "@demo/web", dependencies: { react: "^19.0.0" } },
    descriptor: fixture.descriptor,
    files: blockFiles,
    identity: "fixture:upstash-redis",
    revision: "commit-or-fingerprint",
    state: { version: 1, installations: [] },
    statePath: join(fixture.cwd, ".deesse/blocks.json"),
    packageManager: { pm: "pnpm" },
  })
}

async function expectConsumerLink(
  plan: Awaited<ReturnType<typeof createAddPlan>>,
  fixture: TestFixture
) {
  const targetWrite = plan.writes.find(
    (item) => item.path === fixture.targetPath
  )
  expect(targetWrite).toBeDefined()
  expect(
    JSON.parse(new TextDecoder().decode(targetWrite?.contents)).dependencies
  ).toEqual({ react: "^19.0.0", "@workspace/cache": "workspace:*" })
  expect(await readFile(fixture.targetPath, "utf8")).toContain("@demo/web")
}

function expectOutputDependencies() {
  expect(JSON.parse(outputManifest).dependencies).toEqual({
    "@upstash/redis": "^1.0.0",
  })
}

async function expectEnvironmentDeclaration(
  plan: Awaited<ReturnType<typeof createAddPlan>>,
  fixture: TestFixture
) {
  const envWrite = plan.writes.find(
    (item) => item.path === join(fixture.cwd, ".env.example")
  )
  expect(new TextDecoder().decode(envWrite?.contents)).toContain(
    "UPSTASH_REDIS_REST_TOKEN=\n"
  )
}

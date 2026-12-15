#!/usr/bin/env node
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..")
const lockfile = await readFile(path.join(root, "pnpm-lock.yaml"), "utf8")
const tempRoot = await mkdtemp(path.join(process.env.RUNNER_TEMP ?? os.tmpdir(), "deesse-packed-consumer-"))
const packageDir = path.join(tempRoot, "packed")
const consumerDir = path.join(tempRoot, "consumer")

async function catalogVersion(name) {
  const lines = lockfile.split(/\r?\n/)
  const start = lines.findIndex((line) => line === "catalogs:")
  if (start < 0) throw new Error("pnpm-lock.yaml has no catalogs section")

  let currentName
  for (const line of lines.slice(start + 1)) {
    if (line === "importers:") break
    const entry = line.match(/^ {4}(?:"([^"]+)"|'([^']+)'|([^:]+)):\s*$/)
    if (entry) {
      currentName = entry[1] ?? entry[2] ?? entry[3]
      continue
    }
    const version = line.match(/^ {6}version: (.+)$/)
    if (currentName === name && version) return version[1].trim()
  }
  // React type packages are pinned through pnpm overrides instead of the catalog.
  // Read their installed versions from the frozen workspace install.
  for (const workspace of ["apps/deesse", "apps/deesse-drizzle-adapter"]) {
    try {
      const source = await readFile(path.join(root, workspace, "node_modules", name, "package.json"), "utf8")
      return JSON.parse(source).version
    } catch (error) {
      if (error?.code !== "ENOENT") throw error
    }
  }
  throw new Error(`Could not resolve ${name} from the locked catalog or package links`)
}

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${command} exited with ${result.status}`)
}

function exportedFiles(exports) {
  const files = []
  for (const value of Object.values(exports)) {
    if (typeof value === "string") {
      files.push(value)
      continue
    }
    if (!value || typeof value !== "object") continue
    for (const target of Object.values(value)) {
      if (typeof target === "string") files.push(target)
    }
  }
  return [...new Set(files)]
}

async function assertPackedExports(packageName, tarball) {
  const manifestPath = packageName === "deesse"
    ? path.join(root, "apps/deesse/package.json")
    : path.join(root, "apps/deesse-drizzle-adapter/package.json")
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"))
  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- tar is a standard build tool on local and GitHub Linux runners.
  const listing = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
  const entries = new Set(listing.split(/\r?\n/).filter(Boolean))

  for (const target of exportedFiles(manifest.exports)) {
    assert(
      entries.has(`package/${target.replace(/^\.\//, "")}`),
      `${packageName} export target is absent from tarball: ${target}`,
    )
  }
}

try {
  await mkdir(packageDir)
  await mkdir(path.join(consumerDir, "consumer-tests"), { recursive: true })
  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- pnpm is the locked package manager set up by the repo and CI workflow.
  run("pnpm", ["--filter", "deesse", "pack", "--pack-destination", packageDir])
  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- pnpm is the locked package manager set up by the repo and CI workflow.
  run("pnpm", ["--filter", "@deessejs/drizzle-adapter", "pack", "--pack-destination", packageDir])

  const tarballs = await readdir(packageDir)
  const deesseTarball = path.join(packageDir, tarballs.find((file) => file.startsWith("deesse-") && file.endsWith(".tgz")) ?? "")
  const adapterTarball = path.join(packageDir, tarballs.find((file) => file.startsWith("deessejs-drizzle-adapter-") && file.endsWith(".tgz")) ?? "")
  assert(tarballs.includes(path.basename(deesseTarball)), "Deesse tarball was not created")
  assert(tarballs.includes(path.basename(adapterTarball)), "adapter tarball was not created")
  await assertPackedExports("deesse", deesseTarball)
  await assertPackedExports("@deessejs/drizzle-adapter", adapterTarball)

  await writeFile(path.join(consumerDir, "consumer-tests/public-exports.ts"), await readFile(path.join(root, "apps/deesse/consumer-tests/public-exports.ts")))
  await writeFile(path.join(consumerDir, "consumer-tests/admin-exports.tsx"), await readFile(path.join(root, "apps/deesse/consumer-tests/admin-exports.tsx")))
  await writeFile(path.join(consumerDir, "consumer-tests/framework-auth.ts"), await readFile(path.join(root, "apps/deesse/consumer-tests/framework-auth.ts")))
  await writeFile(path.join(consumerDir, "consumer-tests/adapter-exports.ts"), await readFile(path.join(root, "apps/deesse-drizzle-adapter/consumer-tests/public-exports.ts")))
  await writeFile(path.join(consumerDir, "consumer-tests/framework-runtime.mjs"), await readFile(path.join(root, "apps/deesse/consumer-tests/framework-runtime.mjs")))

  const pinned = {
    "@types/node": await catalogVersion("@types/node"),
    "@types/react": await catalogVersion("@types/react"),
    "@types/react-dom": await catalogVersion("@types/react-dom"),
    "@orpc/server": await catalogVersion("@orpc/server"),
    "@better-auth/cimd": await catalogVersion("@better-auth/cimd"),
    "@better-auth/mcp": await catalogVersion("@better-auth/mcp"),
    "@better-auth/memory-adapter": await catalogVersion("@better-auth/memory-adapter"),
    "@better-auth/oauth-provider": await catalogVersion("@better-auth/oauth-provider"),
    "better-auth": await catalogVersion("better-auth"),
    "deesse": `file:${path.relative(consumerDir, deesseTarball)}`,
    "@deessejs/drizzle-adapter": `file:${path.relative(consumerDir, adapterTarball)}`,
    "drizzle-orm": await catalogVersion("drizzle-orm"),
    "next": await catalogVersion("next"),
    "postgres": await catalogVersion("postgres"),
    "react": await catalogVersion("react"),
    "react-dom": await catalogVersion("react-dom"),
    "typescript": await catalogVersion("typescript"),
    "zod": await catalogVersion("zod"),
  }
  await writeFile(path.join(consumerDir, "package.json"), JSON.stringify({
    name: "deesse-packed-consumer-check",
    private: true,
    type: "module",
    packageManager: "pnpm@11.0.0",
    dependencies: pinned,
  }, null, 2) + "\n")
  await writeFile(path.join(consumerDir, "pnpm-workspace.yaml"), [
    "packages: []",
    "allowBuilds:",
    '  "esbuild": true',
    '  "sharp": true',
    "",
  ].join("\n"))
  await writeFile(path.join(consumerDir, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "NodeNext",
      moduleResolution: "NodeNext",
      strict: true,
      exactOptionalPropertyTypes: true,
      noUncheckedIndexedAccess: true,
      verbatimModuleSyntax: true,
      isolatedModules: true,
      skipLibCheck: true,
      jsx: "react-jsx",
      types: ["node"],
      noEmit: true,
    },
    include: ["consumer-tests/**/*.ts", "consumer-tests/**/*.tsx"],
  }, null, 2) + "\n")

  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- pnpm is the locked package manager set up by the repo and CI workflow.
  run("pnpm", ["install", "--no-frozen-lockfile"], consumerDir)
  // oxlint-disable-next-line sonarjs/no-os-command-from-path -- pnpm is the locked package manager set up by the repo and CI workflow.
  run("pnpm", ["exec", "tsc", "--noEmit", "-p", "tsconfig.json"], consumerDir)
  run(process.execPath, ["consumer-tests/framework-runtime.mjs"], consumerDir)

  const resolved = execFileSync(process.execPath, ["--input-type=module", "-e", [
    'import { realpathSync } from "node:fs"',
    'import { createRequire } from "node:module"',
    'const require = createRequire(import.meta.url)',
    'const paths = [require.resolve("deesse"), require.resolve("deesse/plugins/admin"), require.resolve("@deessejs/drizzle-adapter")].map((file) => realpathSync(file))',
    `if (paths.some((file) => file.startsWith(${JSON.stringify(root)}))) throw new Error("consumer resolved a workspace package instead of the packed artifact")`,
    'const deesse = await import("deesse")',
    'const admin = await import("deesse/plugins/admin")',
    'const adapter = await import("@deessejs/drizzle-adapter")',
    'if (![deesse.createDeesse, admin.admin, adapter.drizzleAdapter].every((value) => typeof value === "function")) throw new Error("a packed public export did not resolve")',
    'console.log("Packed runtime exports resolved from the isolated consumer")',
  ].join("\n")], { cwd: consumerDir, encoding: "utf8" })
  process.stdout.write(resolved)
  process.stdout.write("Packed Deesse and adapter consumer checks passed without publishing.\n")
} finally {
  await rm(tempRoot, { recursive: true, force: true })
}

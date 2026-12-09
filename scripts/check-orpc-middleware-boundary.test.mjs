import assert from "node:assert/strict"
import { after, describe, it } from "node:test"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { inspectOrpcMiddleware } from "./check-orpc-middleware-boundary.mjs"

const roots = []

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "orpc-middleware-guard-"))
  roots.push(root)
  await mkdir(join(root, "packages/api/src/orpc"), { recursive: true })
  return root
}

async function source(root, path, text) {
  const file = join(root, path)
  await mkdir(join(file, ".."), { recursive: true })
  await writeFile(file, text)
}

after(async () => Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))))

describe("oRPC middleware boundary", () => {
  it("allows modules in the canonical middleware directory", async () => {
    const root = await fixture()
    await source(
      root,
      "packages/api/src/orpc/middleware/auth.ts",
      'import { base } from "../base.js"; export const auth = base.middleware(async ({ next }) => next())',
    )
    assert.deepEqual(await inspectOrpcMiddleware(root), [])
  })

  it("rejects the existing root modules and named nested modules outside the directory", async () => {
    const root = await fixture()
    await source(root, "packages/api/src/orpc/auth-middleware.ts", "export {}")
    await source(root, "packages/api/src/orpc/admin-middleware.ts", "export {}")
    await source(root, "packages/api/src/orpc/internal/rate-middleware.ts", "export {}")
    assert.deepEqual(await inspectOrpcMiddleware(root), [
      "packages/api/src/orpc/admin-middleware.ts",
      "packages/api/src/orpc/auth-middleware.ts",
      "packages/api/src/orpc/internal/rate-middleware.ts",
    ])
  })

  it("finds misnamed base middleware declarations outside the canonical directory", async () => {
    const root = await fixture()
    await source(
      root,
      "packages/api/src/orpc/internal/authorization.ts",
      'import { base as procedureBase } from "../base.js"; export const guard = procedureBase.use(async ({ next }) => next())',
    )
    assert.deepEqual(await inspectOrpcMiddleware(root), [
      "packages/api/src/orpc/internal/authorization.ts",
    ])
  })

  it("ignores route composition, type declarations, tests, and Hono middleware", async () => {
    const root = await fixture()
    await source(
      root,
      "packages/api/src/orpc/routes/example.ts",
      'import { base } from "../base.js"; import { authGuard } from "../middleware/auth.js"; const routeGuard = base.middleware(async ({ next }) => next()); export const route = base.use(authGuard).handler(() => routeGuard)',
    )
    await source(
      root,
      "packages/api/src/orpc/routes/internal/session-middleware.ts",
      "export {}",
    )
    await source(
      root,
      "packages/api/src/orpc/context.ts",
      'export type Middleware = (context: { user: string }) => void; export interface BaseContext { middleware: Middleware }',
    )
    await source(
      root,
      "packages/api/tests/orpc/auth-middleware.test.ts",
      'import { base } from "../../src/orpc/base.js"; export const fixture = base.middleware(async ({ next }) => next())',
    )
    await source(
      root,
      "packages/api/src/http/middleware/session.ts",
      'import type { MiddlewareHandler } from "hono"; export const session: MiddlewareHandler = async (_, next) => next()',
    )
    assert.deepEqual(await inspectOrpcMiddleware(root), [
      "packages/api/src/orpc/routes/internal/session-middleware.ts",
    ])
  })
})

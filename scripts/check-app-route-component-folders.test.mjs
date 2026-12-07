import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, describe, it } from "node:test"
import assert from "node:assert/strict"
import { checkAppRouteComponentFolders } from "./check-app-route-component-folders.mjs"

const roots = []

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "app-component-folder-guard-"))
  roots.push(root)
  await mkdir(join(root, "apps/app/app"), { recursive: true })
  await mkdir(join(root, "apps/app/components"), { recursive: true })
  return root
}

after(async () =>
  Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
)

describe("app route component folder guard", () => {
  it("allows route files and components in the app components directory", async () => {
    const root = await fixture()
    await mkdir(join(root, "apps/app/app/(protected)/organizations"), {
      recursive: true,
    })
    await writeFile(
      join(root, "apps/app/app/(protected)/organizations/page.tsx"),
      "export {}"
    )
    await mkdir(join(root, "apps/app/components/organizations"), {
      recursive: true,
    })
    await writeFile(
      join(root, "apps/app/components/organizations/list.tsx"),
      "export {}"
    )
    const result = await checkAppRouteComponentFolders(root)
    assert.deepEqual(result.violations, [])
  })

  it("rejects components and _components folders under the app route tree", async () => {
    const root = await fixture()
    await mkdir(
      join(root, "apps/app/app/(protected)/organizations/components"),
      {
        recursive: true,
      }
    )
    await mkdir(join(root, "apps/app/app/(protected)/admin/_components"), {
      recursive: true,
    })
    const result = await checkAppRouteComponentFolders(root)
    assert.deepEqual(result.violations, [
      "apps/app/app/(protected)/admin/_components",
      "apps/app/app/(protected)/organizations/components",
    ])
  })

  it("does not inspect other workspaces", async () => {
    const root = await fixture()
    await mkdir(join(root, "apps/web/app/components"), { recursive: true })
    await mkdir(join(root, "apps/docs/src/app/_components"), {
      recursive: true,
    })
    const result = await checkAppRouteComponentFolders(root)
    assert.deepEqual(result.violations, [])
  })
})

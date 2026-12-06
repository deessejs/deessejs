import assert from "node:assert/strict"
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { validatePromotion } from "./product-promotion.mjs"
import { readMarkdownDirectory } from "./product-promotion-files.mjs"

const draftPath = "packages/content/src/release-drafts/1.2.3.mdx"
const draft = {
  path: draftPath,
  content: "---\ntitle: Shipped journey\nversion: 1.2.3\nmilestone: member-invitations\n---\nA reader can invite a member.",
}
const block = (intent, version = "none", milestone = "none", path = "none") =>
  `<!-- release-intent:start -->\nRelease intent: ${intent}\nProduct version: ${version}\nRoadmap milestone: ${milestone}\nEditorial draft: ${path}\n<!-- release-intent:end -->`
const productBody = block("product-release", "1.2.3", "member-invitations", draftPath)

test("accepts an explicit deploy-only promotion", () => {
  assert.deepEqual(
    validatePromotion({ body: block("deploy-only"), drafts: [], publishedReleases: [] }),
    { type: "deploy-only" }
  )
})

test("rejects missing and ambiguous intent fields", () => {
  assert.throws(
    () => validatePromotion({ body: "", drafts: [], publishedReleases: [] }),
    /complete release-intent block/
  )
  assert.throws(
    () => validatePromotion({ body: `${block("deploy-only")}\n${block("deploy-only")}`, drafts: [], publishedReleases: [] }),
    /one complete release-intent block/
  )
  assert.throws(
    () => validatePromotion({ body: block("deploy-only").replace("Product version: none", "Product version: none\nProduct version: none"), drafts: [], publishedReleases: [] }),
    /Ambiguous release-intent field/
  )
})

test("rejects stale or mismatched editorial signals", () => {
  assert.throws(
    () => validatePromotion({ body: productBody, drafts: [], publishedReleases: [] }),
    /found 0/
  )
  assert.throws(
    () => validatePromotion({ body: productBody.replace("member-invitations", "organization-roster"), drafts: [draft], publishedReleases: [] }),
    /does not match/
  )
  assert.throws(
    () => validatePromotion({ body: productBody.replace(draftPath, "packages/content/src/release-drafts/1.2.2.mdx"), drafts: [draft], publishedReleases: [] }),
    /must be packages\/content\/src\/release-drafts\/1.2.3.mdx/
  )
})

test("rejects duplicate product versions in drafts or published releases", () => {
  assert.throws(
    () => validatePromotion({ body: productBody, drafts: [draft, { ...draft, path: "packages/content/src/release-drafts/duplicate.mdx" }], publishedReleases: [] }),
    /Expected one editorial draft/
  )
  assert.throws(
    () => validatePromotion({ body: productBody, drafts: [draft], publishedReleases: [{ path: "packages/content/src/releases/1.2.3.mdx", content: "---\nversion: 1.2.3\n---\nAlready public." }] }),
    /already exists in the public release collection/
  )
})

test("keeps public release content out of the promotion diff", () => {
  assert.throws(
    () => validatePromotion({ body: block("deploy-only"), drafts: [], publishedReleases: [], changedPublicReleasePaths: ["packages/content/src/releases/new.mdx"] }),
    /cannot change in a promotion PR/
  )
})

test("rejects symlinked release files instead of comparing their target content", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "product-promotion-"))
  context.after(() => rm(root, { recursive: true, force: true }))

  const directory = "packages/content/src/releases"
  const releasesDirectory = join(root, directory)
  await mkdir(releasesDirectory, { recursive: true })
  const target = join(root, "base-release.mdx")
  await writeFile(target, "---\nversion: 0.1.0\n---\nExisting release.")
  await symlink(target, join(releasesDirectory, "0.1.0.mdx"))

  await assert.rejects(readMarkdownDirectory(root, directory), /must be a regular file/)
})

test("accepts one product release with matching roadmap and draft metadata", () => {
  assert.deepEqual(
    validatePromotion({ body: productBody, drafts: [draft], publishedReleases: [] }),
    { type: "product-release", version: "1.2.3", milestone: "member-invitations", draftPath }
  )
})

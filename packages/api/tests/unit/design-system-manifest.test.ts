import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { DesignSystemRegistryItemV1 } from "@workspace/contracts/v1"
import { designSystemContentDigest, parseDesignSystemDraft } from "../../src/core/design-system/manifest.js"

const fixtureRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../fixtures/design-system")

async function fixture(name: string) {
  return DesignSystemRegistryItemV1.parse(JSON.parse(await readFile(resolve(fixtureRoot, name), "utf8")))
}

describe("design-system manifest boundaries", () => {
  it("keeps Component and Section source as text and binds digests to exact bytes", async () => {
    const component = await fixture("compact-action.registry-item.json")
    const section = await fixture("notice-card.registry-item.json")
    const componentDraft = parseDesignSystemDraft({
      kind: "component",
      slug: "compact-action",
      metadata: { title: component.title, description: component.description, category: "actions", tags: [], sortOrder: 1 },
      registryItem: component,
    })
    const sectionDraft = parseDesignSystemDraft({
      kind: "section",
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
      registryItem: section,
    })

    expect(sectionDraft.registryItem.files).toHaveLength(2)
    expect(sectionDraft.registryItem.files[0]?.content).toContain("export function NoticeCard")
    expect(designSystemContentDigest(sectionDraft)).toMatch(/^[a-f0-9]{64}$/)
    expect(designSystemContentDigest(sectionDraft)).not.toBe(designSystemContentDigest({
      ...sectionDraft,
      registryItem: {
        ...sectionDraft.registryItem,
        files: sectionDraft.registryItem.files.map((file, index) => index === 0 ? { ...file, content: `${file.content} ` } : file),
      },
    }))
    expect(componentDraft.registryItem.type).toBe("registry:ui")
  })

  it("rejects mismatched kinds, unsafe paths, and executable payloads outside the text manifest", async () => {
    const section = await fixture("notice-card.registry-item.json")
    expect(() => parseDesignSystemDraft({
      kind: "component",
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
      registryItem: section,
    })).toThrow("Registry item type does not match the item kind")
    expect(() => parseDesignSystemDraft({
      kind: "section",
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
      registryItem: {
        ...section,
        files: section.files.map((file: { path: string }, index: number) => index === 0 ? { ...file, path: "../private.tsx" } : file),
      },
    })).toThrow("safe relative paths")
    expect(() => parseDesignSystemDraft({
      kind: "section",
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
      registryItem: {
        ...section,
        files: section.files.map((file: { target?: string }, index: number) => index === 0 ? { ...file, target: "@components/../../outside.tsx" } : file),
      },
    })).toThrow("Registry file targets must be safe relative paths")
  })

  it("rejects package and registry dependencies outside the initial bounded profile", async () => {
    const section = await fixture("notice-card.registry-item.json")
    const draft = {
      kind: "section" as const,
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
      registryItem: section,
    }
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, dependencies: ["unreviewed-package"] },
    })).toThrow("does not allow package or registry dependencies")
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, registryDependencies: ["https://registry.example/item.json"] },
    })).toThrow("does not allow package or registry dependencies")
  })
})

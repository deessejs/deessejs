import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { DesignSystemRegistryItemV1 } from "@workspace/contracts/v1"
import { designSystemContentDigest, parseDesignSystemDraft, parseFirstPartyRegistryDependency } from "@workspace/core/design-system"
import { API_BASE_PATH } from "../../src/constants/base-path.js"
import { serverEnv } from "@workspace/env/server"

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
    })).toThrow("does not allow npm package dependencies")
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: {
        ...section,
        files: section.files.map((file, index) => index === 0
          ? { ...file, content: `import type { ComponentProps } from "react"\n${file.content}` }
          : file),
      },
    })).toThrow("unsupported import react")
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, registryDependencies: ["https://registry.example/item.json"] },
    })).toThrow("pinned DeesseJS version URL")
    expect(parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, registryDependencies: ["button"] },
    }).registryItem.registryDependencies).toEqual(["button"])
  })

  it("accepts a one-file registry:component Component and rejects normalized path collisions", async () => {
    const component = await fixture("compact-action.registry-item.json")
    const composition = parseDesignSystemDraft({
      kind: "component",
      slug: "compact-action",
      metadata: { title: component.title, description: component.description, category: "actions", tags: [], sortOrder: 1 },
      registryItem: {
        ...component,
        type: "registry:component",
        registryDependencies: ["button"],
        files: [{ ...component.files[0], type: "registry:component" }],
      },
    })
    expect(composition.registryItem.files).toHaveLength(1)
    expect(composition.registryItem.type).toBe("registry:component")

    expect(() => parseDesignSystemDraft({
      kind: "component",
      slug: "compact-action",
      metadata: { title: component.title, description: component.description, category: "actions", tags: [], sortOrder: 1 },
      registryItem: {
        ...component,
        files: [
          component.files[0],
          { ...component.files[0], path: "registry/default/caf\u0065\u0301.tsx" },
        ],
      },
    })).toThrow("normalized Unicode")
  })

  it("accepts a nested multi-file registry:component composition with explicit per-file types", async () => {
    const component = await fixture("action-card.registry-item.json")
    const draft = parseDesignSystemDraft({
      kind: "component",
      slug: "action-card",
      metadata: { title: component.title, description: component.description, category: "marketing", tags: [], sortOrder: 3 },
      registryItem: component,
    })
    expect(draft.registryItem.type).toBe("registry:component")
    expect(draft.registryItem.files.map((file) => file.type)).toEqual(["registry:component", "registry:lib"])
  })

  it("accepts only pinned DeesseJS version URLs for first-party registry dependencies", () => {
    const dependencyUrl = new URL(`${API_BASE_PATH}/r/versions/components/call-to-action/3.json`, serverEnv.API_BASE_URL).toString()
    expect(parseFirstPartyRegistryDependency(dependencyUrl)).toMatchObject({
      kind: "component",
      slug: "call-to-action",
      version: 3,
      key: "component:call-to-action@3",
    })
    for (const dependency of [
      new URL(`${API_BASE_PATH}/r/components/call-to-action.json`, serverEnv.API_BASE_URL).toString(),
      "https://example.com/r/versions/components/call-to-action/3.json",
      new URL(`${API_BASE_PATH}/r/versions/components/call-to-action/latest.json`, serverEnv.API_BASE_URL).toString(),
    ]) {
      expect(() => parseFirstPartyRegistryDependency(dependency)).toThrow("pinned DeesseJS version URL")
    }
  })

  it("requires target paths for registry:file and registry:page payloads", async () => {
    const component = await fixture("compact-action.registry-item.json")
    for (const type of ["registry:file", "registry:page"] as const) {
      expect(() => DesignSystemRegistryItemV1.parse({
        ...component,
        files: [{ ...component.files[0], type, target: undefined }],
      })).toThrow(`${type} files require a target`)
    }
  })

  it("rejects target collisions and file-directory collisions", async () => {
    const section = await fixture("notice-card.registry-item.json")
    const draft = {
      kind: "section" as const,
      slug: "notice-card",
      metadata: { title: section.title, description: section.description, category: "content", tags: ["notice"], sortOrder: 2 },
    }
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, files: section.files.map((file) => ({ ...file, target: "@components/sections/shared.tsx" })) },
    })).toThrow("targets must be unique")
    expect(() => parseDesignSystemDraft({
      ...draft,
      registryItem: { ...section, files: [
        { ...section.files[0], path: "shared" },
        { ...section.files[1], path: "shared/child.tsx" },
      ] },
    })).toThrow("file as a directory")
  })
})

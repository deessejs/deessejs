import { existsSync, readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { CATEGORY_LABELS } from "@workspace/core/templates/labels"
import { TEMPLATE_IMAGE_FILENAMES } from "@workspace/core/templates/image-names"

const __dirname = dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = join(__dirname, "..", "..", "..", "..", "apps", "web", "public")

describe("template category labels", () => {
  it("retains the public filter slugs, including currently empty categories", () => {
    expect(Object.keys(CATEGORY_LABELS).sort()).toEqual([
      "ai", "ai-agent", "content", "desktop", "docs", "landing", "library", "marketing", "saas",
    ])
  })
})

describe("template image names", () => {
  it("contains only bare filenames", () => {
    for (const name of TEMPLATE_IMAGE_FILENAMES) {
      expect(name).not.toContain("/")
      expect(name).not.toContain("\\")
      expect(name).not.toContain("..")
    }
  })

  it("lists files deployed in apps/web/public", () => {
    const deployed = new Set(readdirSync(PUBLIC_DIR).filter((entry) => entry.endsWith(".png")))
    expect(TEMPLATE_IMAGE_FILENAMES.filter((name) => !deployed.has(name))).toEqual([])
  })

  it("names files that exist", () => {
    for (const name of TEMPLATE_IMAGE_FILENAMES) {
      expect(existsSync(join(PUBLIC_DIR, name))).toBe(true)
    }
  })
})

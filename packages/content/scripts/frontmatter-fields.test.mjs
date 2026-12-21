import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { describe, it } from "node:test"
import { parseFields } from "./frontmatter-fields.mjs"

const post = await readFile(
  new URL("../src/posts/drizzle-vs-prisma.mdx", import.meta.url),
  "utf8"
)

describe("content feed frontmatter fields", () => {
  it("preserves apostrophes inside double-quoted descriptions", () => {
    const { field } = parseFields(post)

    assert.equal(
      field("description"),
      "Three reasons: smaller bundle, no codegen step in the hot path, and a schema that's actually readable by an agent."
    )
  })
})

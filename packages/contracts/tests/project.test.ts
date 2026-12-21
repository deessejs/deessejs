import { describe, expect, it } from "vitest"

import { ProjectDisplayNameUpdateV1 } from "../src/v1/project.js"

describe("ProjectDisplayNameUpdateV1", () => {
  it("accepts a trimmed name and clearing with null", () => {
    expect(
      ProjectDisplayNameUpdateV1.parse({ displayName: " My App " })
    ).toEqual({
      displayName: "My App",
    })
    expect(ProjectDisplayNameUpdateV1.parse({ displayName: null })).toEqual({
      displayName: null,
    })
  })

  it("rejects blank and overlong names", () => {
    expect(
      ProjectDisplayNameUpdateV1.safeParse({ displayName: "   " }).success
    ).toBe(false)
    expect(
      ProjectDisplayNameUpdateV1.safeParse({ displayName: "x".repeat(81) })
        .success
    ).toBe(false)
  })
})

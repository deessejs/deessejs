import { expect, it } from "vitest"
import { affectedSelectionFixture } from "./selection-source.js"

it("is selected for a change to its imported source", () => {
  expect(affectedSelectionFixture).toBe("selected")
})

import { is } from "@deessejs/errors"
import { describe, expect, it } from "vitest"
import {
  DeesseError,
  DesignSystemAccessDeniedError,
  DesignSystemError,
  DomainError,
} from "../src/errors/index.js"

describe("Core business errors", () => {
  it("matches a leaf through its domain and family parents", () => {
    const failure = {
      id: "design-system.access-denied",
      category: "forbidden" as const,
      safeMessage: "forbidden",
      safeData: {},
    }
    const error = DesignSystemAccessDeniedError({
      failure,
      domain: "domain",
      family: "design-system",
      code: "DESIGN_SYSTEM_ACCESS_DENIED",
    })

    expect(is(error, DesignSystemAccessDeniedError)).toBe(true)
    expect(is(error, DesignSystemError)).toBe(true)
    expect(is(error, DomainError)).toBe(true)
    expect(is(error, DeesseError)).toBe(true)
  })
})

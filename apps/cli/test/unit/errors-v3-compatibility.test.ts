import { ArgsValidationError, is } from "@deessejs/errors"
import { describe, expect, it } from "vitest"

import {
  CompatibilityChildError,
  CompatibilityParentError,
  CompatibilitySiblingError,
  createCompatibilityChildError,
} from "../../src/errors/v3-compatibility-fixture.js"

const validItemId = "1b15d3f0-36d8-4ed7-a2ad-851922eb6d41"

describe("published @deessejs/errors 3.0.0 compatibility", () => {
  it("imports the published package and validates explicitly composed parent and child schemas", () => {
    const { instance, inferredOutput } = createCompatibilityChildError(validItemId)

    expect(instance.fields).toEqual({
      requestId: "request-default",
      itemId: validItemId,
    })
    expect(inferredOutput).toEqual(instance.fields)
    expect(instance.message).toBe(`Request request-default could not find ${validItemId}.`)
    expect(CompatibilityParentError.schema?.["~standard"].vendor).toBe("zod")
    expect(CompatibilityChildError.schema?.["~standard"].vendor).toBe("zod")
  })

  it("rejects invalid child fields with the package validation error", () => {
    expect(() => CompatibilityChildError({ itemId: "not-a-uuid" })).toThrow(ArgsValidationError)
  })

  it("matches the child and its parent family, but not a sibling", () => {
    const { instance } = createCompatibilityChildError(validItemId)
    const sibling = CompatibilitySiblingError({ otherId: validItemId })

    expect(is(instance, CompatibilityChildError)).toBe(true)
    expect(is(instance, CompatibilityParentError)).toBe(true)
    expect(is(instance, CompatibilitySiblingError)).toBe(false)
    expect(is(sibling, CompatibilityParentError)).toBe(true)
  })
})

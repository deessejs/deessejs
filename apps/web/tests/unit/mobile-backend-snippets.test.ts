import { describe, expect, it } from "vitest"

import { MOBILE_BACKEND_SNIPPETS } from "../../src/components/product/use-case/mobile-backend-snippets.js"

describe("mobile Better Auth session snippet", () => {
  it("keeps the token interpolation in the generated example source", () => {
    expect(MOBILE_BACKEND_SNIPPETS["better-auth-session"].files[0]?.code).toContain(
      "Bearer ${token}",
    )
  })
})

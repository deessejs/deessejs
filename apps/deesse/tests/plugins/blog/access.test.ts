import { describe, expect, it } from "vitest"
import { resolveBlogManagementAccess } from "../../../src/plugins/blog/access.js"

describe("Blog management access", () => {
  it("requires a session", () => {
    expect(resolveBlogManagementAccess(null)).toBe("unauthenticated")
  })

  it("allows only the exact administrator role", () => {
    expect(resolveBlogManagementAccess({ role: "admin" })).toBe("allowed")
  })

  it("denies signed-in users without the exact administrator role", () => {
    expect(resolveBlogManagementAccess({ role: "user" })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: "administrator" })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: "user,admin" })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: "admin,user" })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: "user, admin" })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: ["user", "admin"] })).toBe("forbidden")
    expect(resolveBlogManagementAccess({ role: null })).toBe("forbidden")
  })
})
